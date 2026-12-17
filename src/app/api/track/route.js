import {queueVisits} from '../../../lib/analyticsQueue';
import {limit} from '../../../lib/rateLimit';

/**
 * POST /api/track: anonymous visitor counts from lib/analytics.js. Answers at once; the events are queued in
 * memory and forwarded in bulk (lib/analyticsQueue.js). The commerce API checks every event.
 */
export async function POST(request) {
  const slow = limit(request, 'track', 120, 60_000);
  if (slow) return slow;
  if (Number(request.headers.get('content-length') || 0) > 32_000) return new Response(null, {status: 413});
  const body = await request.json().catch(() => null);
  const events = Array.isArray(body?.events) ? body.events.slice(0, 20) : [];
  if (events.length) queueVisits(request.headers.get('user-agent') || '', events);
  return new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}});
}
