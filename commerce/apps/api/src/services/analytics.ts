import {z} from 'zod';
import {FUNNELS, isFunnelStep, type AnalyticsSite, type AnalyticsSummary, type FunnelId} from '@sc/contracts';
import {prisma} from '../lib/db.js';
import {ulid} from '../lib/ids.js';
import {logger} from '../lib/logger.js';
import {Prisma} from '../generated/prisma/client.js';

/**
 * Anonymous visitor events (contracts/analytics.ts). Nothing personal is stored: the browser sends a random id per
 * tab visit; the user agent is read only to drop bots and note the device type, and is not kept.
 *
 * Built for traffic: browsers send events in batches; requests only validate and queue them in memory (no database
 * work while the visitor waits), and the queue is written in bulk every few seconds or every few hundred rows.
 * The queue is capped, so a flood cannot exhaust memory, and is flushed on shutdown. One API process (ADR-0009)
 * means one queue; a few seconds of counts can be lost if the process crashes, which is acceptable for analytics.
 */
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|axios|node-fetch|go-http|java\//i;
const deviceOf = (ua: string) => (/ipad|tablet/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop');
/** Path only: no query string or fragment, which can carry tokens (report passes) or personal details. */
const pathOnly = (value: string) => value.split(/[?#]/)[0]!.slice(0, 200);
const hostOf = (value?: string) => { try { return value ? new URL(value).hostname.replace(/^www\./, '').slice(0, 120) : null; } catch { return null; } };
/** A clicked link: internal links as a path, other sites as host + path, never their query string. */
const targetOf = (value: string) => { try { const u = new URL(value, 'https://www.numericcvaastu.com'); return (/numericcvaastu\.(com|in|org)$/.test(u.hostname) ? u.pathname : `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`).slice(0, 300); } catch { return null; } };

const Session = z.string().regex(/^[A-Za-z0-9_-]{8,32}$/);
const Path = z.string().trim().min(1).max(600).startsWith('/');
export const EventIn = z.discriminatedUnion('kind', [
  z.object({kind: z.literal('view'), session: Session, path: Path, referrer: z.string().max(600).optional()}),
  z.object({kind: z.literal('step'), session: Session, path: Path, funnel: z.string().max(24), step: z.string().max(24), item: z.string().trim().max(80).optional()}),
  z.object({kind: z.literal('click'), session: Session, path: Path, target: z.string().max(1000)}),
]);
export const EventsIn = z.object({events: z.array(EventIn).min(1).max(20)});

type Row = Prisma.AnalyticsEventCreateManyInput;
/** The events worth keeping, as rows. Bots and unknown funnel steps are dropped. */
function toRows(site: AnalyticsSite, userAgent: string, events: z.infer<typeof EventIn>[]): Row[] {
  if (!userAgent || BOT.test(userAgent)) return [];
  const device = deviceOf(userAgent);
  return events.flatMap((e): Row[] => {
    const base = {id: ulid(), site, session: e.session, kind: e.kind, path: pathOnly(e.path), device};
    if (e.kind === 'view') return [{...base, referrer: hostOf(e.referrer)}];
    if (e.kind === 'step') return isFunnelStep(e.funnel, e.step) && FUNNELS[e.funnel as FunnelId].site === site ? [{...base, funnel: e.funnel, step: e.step, item: e.item || null}] : [];
    const target = targetOf(e.target);
    return target ? [{...base, target}] : [];
  });
}

const FLUSH_MS = 5_000, FLUSH_ROWS = 500, MAX_QUEUED = 20_000, CHUNK = 1_000;
let queue: Row[] = [];
let timer: NodeJS.Timeout | null = null;
let writing: Promise<void> | null = null;
let dropped = 0;

/** Queues the events for the next bulk write and returns how many were kept. Never touches the database. */
export function recordEvents(site: AnalyticsSite, userAgent: string, events: z.infer<typeof EventIn>[]) {
  const all = toRows(site, userAgent, events);
  const rows = all.slice(0, Math.max(0, MAX_QUEUED - queue.length));
  dropped += all.length - rows.length;
  if (!rows.length) return 0;
  queue.push(...rows);
  if (queue.length >= FLUSH_ROWS) void flushAnalytics();
  else if (!timer) { timer = setTimeout(() => void flushAnalytics(), FLUSH_MS); timer.unref(); }
  return rows.length;
}

/** Writes everything queued, in bulk. One write at a time; a failed write goes back on the queue (within its cap). */
export async function flushAnalytics(): Promise<void> {
  if (timer) { clearTimeout(timer); timer = null; }
  while (writing) await writing;
  if (dropped) { logger.warn({dropped}, 'analytics queue was full; events dropped'); dropped = 0; }
  if (!queue.length) return;
  const batch = queue;
  queue = [];
  writing = (async () => {
    for (let i = 0; i < batch.length; i += CHUNK) {
      const chunk = batch.slice(i, i + CHUNK);
      try { await prisma.analyticsEvent.createMany({data: chunk}); } catch (err) {
        const rest = batch.slice(i);
        queue = [...rest, ...queue].slice(0, MAX_QUEUED);
        logger.warn({err, rows: rest.length}, 'analytics write failed; will retry');
        if (!timer) { timer = setTimeout(() => void flushAnalytics(), FLUSH_MS * 6); timer.unref(); }
        return;
      }
    }
  })().finally(() => { writing = null; });
  await writing;
}

const n = (v: bigint | number | null) => Number(v ?? 0);
type Summary = Omit<AnalyticsSummary, 'from' | 'to'>;
const cache = new Map<string, {at: number; data: Promise<Summary>}>();
const CACHE_MS = 60_000;
/** Counts for the back office, kept for a minute so several staff refreshing the page cost one set of queries. */
export function analyticsSummary(from: Date, to: Date, site?: AnalyticsSite): Promise<Summary> {
  const key = `${from.toISOString()}|${to.toISOString()}|${site ?? ''}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.data;
  if (cache.size > 50) cache.clear();
  const data = summarise(from, to, site);
  cache.set(key, {at: Date.now(), data});
  data.catch(() => cache.delete(key));
  return data;
}
export const clearAnalyticsCache = () => cache.clear();

/** Days are Indian Standard Time. `site` narrows pages, referrers and devices. */
async function summarise(from: Date, to: Date, site?: AnalyticsSite): Promise<Summary> {
  const where = Prisma.sql`at BETWEEN ${from} AND ${to}${site ? Prisma.sql` AND site = ${site}` : Prisma.empty}`;
  const [totals, daily, pages, referrers, devices, steps, items, clicks] = await Promise.all([
    prisma.$queryRaw<{views: bigint; visits: bigint}[]>`SELECT COUNT(*) AS views, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'view' AND ${where}`,
    prisma.$queryRaw<{day: string; views: bigint; visits: bigint}[]>`SELECT DATE_FORMAT(CONVERT_TZ(at, '+00:00', '+05:30'), '%Y-%m-%d') AS day, COUNT(*) AS views, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'view' AND ${where} GROUP BY day ORDER BY day`,
    prisma.$queryRaw<{site: AnalyticsSite; path: string; views: bigint; visits: bigint}[]>`SELECT site, path, COUNT(*) AS views, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'view' AND ${where} GROUP BY site, path ORDER BY views DESC LIMIT 300`,
    prisma.$queryRaw<{host: string; visits: bigint}[]>`SELECT referrer AS host, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'view' AND referrer IS NOT NULL AND ${where} GROUP BY referrer ORDER BY visits DESC LIMIT 20`,
    prisma.$queryRaw<{device: string; visits: bigint}[]>`SELECT device, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'view' AND ${where} GROUP BY device ORDER BY visits DESC`,
    // Funnels span their own site, so they ignore the site filter.
    prisma.$queryRaw<{funnel: string; step: string; visits: bigint}[]>`SELECT funnel, step, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'step' AND at BETWEEN ${from} AND ${to} GROUP BY funnel, step`,
    prisma.$queryRaw<{funnel: string; item: string; step: string; visits: bigint}[]>`SELECT funnel, item, step, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'step' AND item IS NOT NULL AND at BETWEEN ${from} AND ${to} GROUP BY funnel, item, step`,
    prisma.$queryRaw<{path: string; target: string; clicks: bigint; visits: bigint}[]>`SELECT path, target, COUNT(*) AS clicks, COUNT(DISTINCT session) AS visits FROM analytics_events WHERE kind = 'click' AND site = 'main' AND path LIKE '/blog/%' AND at BETWEEN ${from} AND ${to} GROUP BY path, target ORDER BY clicks DESC`,
  ]);
  const pageRows = pages.map((p) => ({site: p.site, path: p.path, views: n(p.views), visits: n(p.visits)}));
  const funnels = (Object.keys(FUNNELS) as FunnelId[]).map((id) => {
    const byItem = new Map<string, Record<string, number>>();
    for (const r of items) if (r.funnel === id) byItem.set(r.item, {...byItem.get(r.item), [r.step]: n(r.visits)});
    return {
      id,
      steps: FUNNELS[id].steps.map((s) => ({key: s.key, visits: n(steps.find((r) => r.funnel === id && r.step === s.key)?.visits ?? 0)})),
      items: [...byItem].map(([item, counts]) => ({item, steps: counts})).sort((a, b) => (b.steps['viewed'] ?? 0) - (a.steps['viewed'] ?? 0)),
    };
  });
  const blogPaths = new Set([...pageRows.filter((p) => p.site === 'main' && p.path.startsWith('/blog/')).map((p) => p.path), ...clicks.map((c) => c.path)]);
  const blog = [...blogPaths].map((path) => {
    const page = pageRows.find((p) => p.site === 'main' && p.path === path);
    return {path, views: page?.views ?? 0, visits: page?.visits ?? 0, clicks: clicks.filter((c) => c.path === path).map((c) => ({target: c.target, clicks: n(c.clicks), visits: n(c.visits)}))};
  }).sort((a, b) => b.views - a.views);
  return {
    totals: {views: n(totals[0]?.views ?? 0), visits: n(totals[0]?.visits ?? 0)},
    daily: daily.map((d) => ({day: d.day, views: n(d.views), visits: n(d.visits)})),
    pages: pageRows, referrers: referrers.map((r) => ({host: r.host, visits: n(r.visits)})), devices: devices.map((d) => ({device: d.device, visits: n(d.visits)})),
    funnels, blog,
  };
}

/** Events older than about 13 months are deleted by the cleanup job. */
export const ANALYTICS_KEEP_DAYS = 400;
export const purgeOldEvents = (now = new Date()) => prisma.analyticsEvent.deleteMany({where: {at: {lt: new Date(now.getTime() - ANALYTICS_KEEP_DAYS * 86_400_000)}}});
