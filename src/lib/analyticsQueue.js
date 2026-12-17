import 'server-only';
import {apiUrl} from './bookings';

/**
 * Server side of the visitor counts (lib/analytics.js). The site runs as one long-lived Node process on
 * Hostinger, so /api/track only drops each browser batch into this in-memory queue and answers at once. Every few
 * seconds (or sooner when busy) the whole queue goes to the commerce API in one request, so a thousand visitors
 * cost a handful of server-to-server calls. The queue is capped; if the API is down, batches wait and are retried.
 * Needs SITE_BOOKINGS_SECRET (as bookings do); without it nothing is queued.
 */
const SEND_MS = 5000, PER_REQUEST = 400, MAX_QUEUED = 5000, RETRY_MS = 30_000;
let batches = [];
let timer = null;
let sending = false;
let dropped = 0;

const schedule = (ms) => { if (!timer) { timer = setTimeout(send, ms); timer.unref?.(); } };

export function queueVisits(userAgent, events) {
  if (!process.env.SITE_BOOKINGS_SECRET) return;
  if (batches.length >= MAX_QUEUED) { dropped++; return; }
  batches.push({userAgent: String(userAgent).slice(0, 500), events});
  if (batches.length >= PER_REQUEST) void send(); else schedule(SEND_MS);
}

async function send() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (sending) return schedule(SEND_MS);
  sending = true;
  if (dropped) { console.warn(`Visitor counts: queue full, ${dropped} batches dropped`); dropped = 0; }
  try {
    while (batches.length) {
      const chunk = batches.splice(0, PER_REQUEST);
      const res = await fetch(`${apiUrl()}/api/v1/internal/analytics`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Authorization: `Bearer ${process.env.SITE_BOOKINGS_SECRET}`},
        body: JSON.stringify({batches: chunk}),
        signal: AbortSignal.timeout(10_000),
      }).catch(() => null);
      if (!res || res.status >= 500) { batches = [...chunk, ...batches].slice(0, MAX_QUEUED); schedule(RETRY_MS); return; }
      if (!res.ok) console.error('Visitor counts not recorded', res.status, (await res.text()).slice(0, 200));
    }
  } finally {
    sending = false;
  }
}
