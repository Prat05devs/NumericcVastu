import {describe, expect, it} from 'vitest';
import {Client, customer, staff, prisma} from '../support/helpers.js';
import {ulid} from '../../src/lib/ids.js';
import {clearAnalyticsCache, flushAnalytics, recordEvents} from '../../src/services/analytics.js';

const browser = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'};
const secret = {Authorization: 'Bearer test-site-bookings-secret-0123456789abcdefghij'};
const session = () => `s${ulid().toLowerCase()}`;
const ist = (d = new Date()) => new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 10);
const today = ist();

describe('visitor counts', () => {
  it('keeps shop events without personal data, and drops bots and unknown steps', async () => {
    const s = session();
    const shop = await new Client().init();
    const r = await shop.post('/analytics/collect', {events: [
      {kind: 'view', session: s, path: '/products/rose-quartz?utm_source=ig#top', referrer: 'https://www.instagram.com/some/post'},
      {kind: 'step', session: s, path: '/products/rose-quartz', funnel: 'shop', step: 'cart', item: 'rose-quartz'},
      {kind: 'step', session: s, path: '/products/rose-quartz', funnel: 'shop', step: 'teleported'},
      {kind: 'step', session: s, path: '/x', funnel: 'report', step: 'paid'}, // a main-site funnel, not the shop's
    ]}, browser);
    expect(r.status).toBe(204);
    // Nothing is written while the visitor waits; the queue is written in bulk.
    expect(await prisma.analyticsEvent.count({where: {session: s}})).toBe(0);
    await flushAnalytics();
    const rows = await prisma.analyticsEvent.findMany({where: {session: s}, orderBy: {kind: 'desc'}});
    expect(rows.map((x) => [x.kind, x.path, x.funnel, x.step])).toEqual([['view', '/products/rose-quartz', null, null], ['step', '/products/rose-quartz', 'shop', 'cart']]);
    expect(rows[0]).toMatchObject({site: 'shop', referrer: 'instagram.com', device: 'mobile'});

    const b = session();
    expect((await shop.post('/analytics/collect', {events: [{kind: 'view', session: b, path: '/'}]}, {'User-Agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)'})).status).toBe(204);
    await flushAnalytics();
    expect(await prisma.analyticsEvent.count({where: {session: b}})).toBe(0);
    expect((await shop.post('/analytics/collect', {events: [{kind: 'view', session: 'x', path: 'no-slash'}]}, browser)).status).toBe(422);
  });

  it('a signed-in shopper can send events without a CSRF token', async () => {
    const c = await customer();
    c.csrf = '';
    expect((await c.post('/analytics/collect', {events: [{kind: 'view', session: session(), path: '/cart'}]}, browser)).status).toBe(204);
  });

  it('takes main-website events only with the shared secret, and keeps link clicks without query strings', async () => {
    const site = await new Client().init();
    const s = session();
    const events = [
      {kind: 'view', session: s, path: '/blog/mulank-1'},
      {kind: 'click', session: s, path: '/blog/mulank-1', target: 'https://www.numericcvaastu.com/numerology-report?ref=blog'},
      {kind: 'click', session: s, path: '/blog/mulank-1', target: 'https://www.youtube.com/watch?v=abc'},
    ];
    expect((await site.post('/internal/analytics', {batches: [{userAgent: browser['User-Agent'], events}]})).status).toBe(401);
    const r = await site.post('/internal/analytics', {batches: [{userAgent: browser['User-Agent'], events}]}, secret);
    expect(r.body.data.kept).toBe(3);
    await flushAnalytics();
    expect((await prisma.analyticsEvent.findMany({where: {session: s, kind: 'click'}})).map((x) => x.target).sort()).toEqual(['/numerology-report', 'youtube.com/watch']);
  });

  it('shows staff each funnel step once per visit, per item, and blog link clicks', async () => {
    const owner = await staff('OWNER');
    const before = (await owner.get(`/admin/analytics?from=${today}&to=${today}`)).body.data;
    const site = await new Client().init();
    const a = session(), b = session();
    const step = (s: string, key: string, item = 'consult-career') => ({kind: 'step', session: s, path: '/checkout', funnel: 'consultation', step: key, item});
    await site.post('/internal/analytics', {batches: [{userAgent: browser['User-Agent'], events: [
      {kind: 'view', session: a, path: '/consultations/career-growth-precision'}, step(a, 'viewed'), step(a, 'viewed'), step(a, 'checkout'), step(a, 'pay'),
      step(b, 'viewed'), step(b, 'whatsapp'),
      {kind: 'click', session: b, path: '/blog/mulank-1', target: '/numerology-report'},
    ]}, {userAgent: 'Googlebot/2.1', events: [{kind: 'view', session: b, path: '/blog/mulank-1'}]}, {userAgent: browser['User-Agent'], events: [{kind: 'view', session: 'bad', path: 'nope'}]}]}, secret);
    await flushAnalytics();
    clearAnalyticsCache();
    const after = (await owner.get(`/admin/analytics?from=${today}&to=${today}`)).body.data;
    const stepOf = (data: typeof after, key: string) => data.funnels.find((f: {id: string}) => f.id === 'consultation').steps.find((s: {key: string}) => s.key === key).visits;
    expect(stepOf(after, 'viewed') - stepOf(before, 'viewed')).toBe(2); // a's two 'viewed' events count once
    expect(stepOf(after, 'checkout') - stepOf(before, 'checkout')).toBe(1);
    expect(stepOf(after, 'whatsapp') - stepOf(before, 'whatsapp')).toBe(1);
    expect(after.funnels.find((f: {id: string}) => f.id === 'consultation').items.find((i: {item: string}) => i.item === 'consult-career').steps.viewed).toBeGreaterThanOrEqual(2);
    expect(after.totals.views - before.totals.views).toBe(1);
    expect(after.blog.find((p: {path: string}) => p.path === '/blog/mulank-1').clicks.find((c: {target: string}) => c.target === '/numerology-report').clicks).toBeGreaterThanOrEqual(1);
    expect(after.daily.at(-1).day).toBe(today);
  });

  it('absorbs a burst without touching the database per request, caps the queue, and writes what it kept in bulk', async () => {
    const s = session();
    const events = Array.from({length: 20}, (_, i) => ({kind: 'view' as const, session: s, path: `/p/${i}`}));
    let kept = 0;
    for (let i = 0; i < 1_100; i++) kept += recordEvents('shop', browser['User-Agent'], events);
    // While the first bulk write is in flight the queue fills to its cap; the overflow is dropped, not held in memory.
    expect(kept).toBe(20_500);
    await flushAnalytics();
    expect(await prisma.analyticsEvent.count({where: {session: s}})).toBe(kept);
    await prisma.analyticsEvent.deleteMany({where: {session: s}});
  });

  it('is for the owner and marketing only, over a sensible range', async () => {
    expect((await (await staff('MARKETING')).get(`/admin/analytics?from=${today}&to=${today}`)).status).toBe(200);
    expect((await (await staff('FINANCE')).get(`/admin/analytics?from=${today}&to=${today}`)).status).toBe(403);
    expect((await (await staff('OWNER')).get('/admin/analytics?from=2020-01-01&to=2026-01-01')).status).toBe(422);
  });
});
