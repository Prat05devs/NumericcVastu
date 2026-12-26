import {Router} from 'express';
import {z} from 'zod';
import {env} from '../config/env.js';
import {AppError} from '../lib/errors.js';
import {safeEqual} from '../lib/crypto.js';
import {noStore, parse, route, send} from '../lib/http.js';
import {istMidnight} from '../lib/india-time.js';
import {requireStaff} from '../middleware/auth.js';
import {rateLimit} from '../middleware/core.js';
import {analyticsSummary, EventsIn, recordEvents} from '../services/analytics.js';

/**
 * Visitor counts (contracts/analytics.ts). The crystal shop's pages send events straight here; the main website
 * collects them on its own server and forwards them with its shared secret. Staff read the totals in the back office.
 */
export const analyticsRouter = Router();
const r = analyticsRouter;

route(r, {method: 'post', path: '/analytics/collect', access: 'PUBLIC', tag: 'Analytics', summary: 'Record anonymous page views, funnel steps and link clicks from the shop', body: EventsIn}, rateLimit('analytics', 240, 60_000), async (req, res) => {
  noStore(res);
  recordEvents('shop', req.get('User-Agent') ?? '', parse(EventsIn, req.body).events);
  res.status(204).end();
});

/** The main website queues its visitors' batches and forwards them together every few seconds. */
// Each batch is checked on its own, so one malformed browser batch never costs the others their counts.
const Batch = EventsIn.extend({userAgent: z.string().max(500)});
const Forwarded = z.object({batches: z.array(z.unknown()).min(1).max(500)});
route(r, {method: 'post', path: '/internal/analytics', access: 'INTERNAL', tag: 'Analytics', summary: 'Record queued events from the main website (Bearer SITE_BOOKINGS_SECRET)', body: Forwarded}, async (req, res) => {
  noStore(res);
  const secret = env().SITE_BOOKINGS_SECRET;
  if (!secret) throw new AppError('SERVICE_UNAVAILABLE', 503, 'Analytics are not configured.');
  if (!safeEqual(req.get('Authorization') ?? '', `Bearer ${secret}`)) throw new AppError('UNAUTHENTICATED', 401, 'Unauthorized.');
  const body = parse(Forwarded, req.body);
  let kept = 0;
  for (const raw of body.batches) { const b = Batch.safeParse(raw); if (b.success) kept += recordEvents('main', b.data.userAgent, b.data.events); }
  send(res, {kept});
});

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const SummaryQuery = z.object({from: Day, to: Day, site: z.enum(['main', 'shop']).optional()});
route(r, {method: 'get', path: '/admin/analytics', access: 'STAFF:analytics.read', tag: 'Admin reports', summary: 'Page views, funnels and blog link clicks for a date range (IST days)', query: SummaryQuery}, requireStaff('analytics.read'), async (req, res) => {
  noStore(res);
  const q = parse(SummaryQuery, req.query);
  // Whole days in India time.
  const from = istMidnight(q.from), to = new Date(`${q.to}T23:59:59.999+05:30`);
  if (to < from || to.getTime() - from.getTime() > 400 * 86_400_000) throw new AppError('VALIDATION_FAILED', 422, 'Choose a range of up to 400 days.');
  send(res, {from: q.from, to: q.to, ...(await analyticsSummary(from, to, q.site))});
});
