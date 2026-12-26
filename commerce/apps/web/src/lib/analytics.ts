import type {FunnelId} from '@sc/contracts';

/**
 * Anonymous visitor counts for the back office (Visitors & funnels), shop side. Nothing personal is sent: a random
 * id per browser-tab visit, the page path and the shop funnel steps (contracts/analytics.ts). Events are queued and
 * sent together: at 20, after a few quiet seconds, or with sendBeacon as the visitor leaves, so a page visit costs
 * about one small request. The API answers without touching the database and writes the counts in bulk.
 * (The main website has the same queue in src/lib/analytics.js.)
 */
type Event = {kind: 'view'; path: string; referrer?: string} | {kind: 'step'; path: string; funnel: FunnelId; step: string; item?: string};
const ENDPOINT = '/api/v1/analytics/collect';
const BATCH = 20, QUIET_MS = 4000;
const queue: (Event & {session: string})[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let listening = false;
const sent = new Set<string>();

function visitId() {
  try {
    let id = sessionStorage.getItem('cs-visit');
    if (!id) {
      id = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('cs-visit', id);
    }
    return id;
  } catch { return null; }
}

function flush(leaving = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  while (queue.length) {
    const body = JSON.stringify({events: queue.splice(0, BATCH)});
    if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([body], {type: 'application/json'}))) continue;
    void fetch(ENDPOINT, {method: 'POST', headers: {'Content-Type': 'application/json'}, body, keepalive: true, credentials: 'omit'}).catch(() => {});
  }
}

function push(event: Event) {
  if (typeof window === 'undefined' || navigator.webdriver) return;
  const session = visitId();
  if (!session) return;
  if (!listening) {
    listening = true;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
    window.addEventListener('pagehide', () => flush(true));
  }
  queue.push({...event, session});
  if (queue.length >= BATCH) flush();
  else if (!timer) timer = setTimeout(flush, QUIET_MS);
}

/** A shop funnel step, sent once per page. `item` defaults to the product in the address, if any. */
export function track(step: string, item = /^\/products\/([^/]+)/.exec(location.pathname)?.[1]) {
  const key = `${step}|${item ?? ''}|${location.pathname}`;
  if (sent.has(key)) return;
  sent.add(key);
  push({kind: 'step', path: location.pathname, funnel: 'shop', step, ...(item && {item})});
}

let lastView = '';
/** A page view; product pages also count as the funnel's first step. The same page twice in a row (React
 *  re-running an effect) counts once; moving to another page and back counts again. */
export function trackView(path: string) {
  if (path === lastView) return;
  lastView = path;
  let referrer: string | undefined;
  try { if (document.referrer && new URL(document.referrer).host !== location.host) referrer = document.referrer; } catch { /* an unreadable referrer is simply not counted */ }
  push({kind: 'view', path, ...(referrer && {referrer})});
  if (/^\/products\/[^/]+\/?$/.test(path)) track('viewed');
}
