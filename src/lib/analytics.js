/**
 * Anonymous visitor counts for the back office (Admin → Visitors & funnels). Browser side.
 *
 * Nothing personal is sent: a random id per browser-tab visit (sessionStorage), the page path, funnel steps and
 * the links clicked in blog posts. Events wait in a small queue and go to /api/track together: when 20 are queued,
 * after a few quiet seconds, or when the visitor leaves the page (sendBeacon, which survives the tab closing).
 * A typical page visit costs one small request, sent when the browser is idle. Automated browsers are not counted.
 * The funnels and their steps are listed in commerce/packages/contracts/src/analytics.ts.
 */
const ENDPOINT = '/api/track';
const BATCH = 20;
const QUIET_MS = 4000;
let queue = [];
let timer = null;
let listening = false;
const sent = new Set();

const off = () => typeof window === 'undefined' || navigator.webdriver;

function visitId() {
  try {
    let id = sessionStorage.getItem('nv-visit');
    if (!id) {
      id = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('nv-visit', id);
    }
    return id;
  } catch {
    return null;
  }
}

function flush(leaving = false) {
  if (timer) { clearTimeout(timer); timer = null; }
  while (queue.length) {
    const body = JSON.stringify({events: queue.splice(0, BATCH)});
    if (leaving && navigator.sendBeacon?.(ENDPOINT, new Blob([body], {type: 'application/json'}))) continue;
    fetch(ENDPOINT, {method: 'POST', headers: {'Content-Type': 'application/json'}, body, keepalive: true}).catch(() => {});
  }
}

function push(event) {
  if (off()) return;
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

/** A funnel step, e.g. track('report', 'pay'). Each step is sent once per page view. */
export function track(funnel, step, item) {
  const key = `${funnel}|${step}|${item || ''}|${typeof location === 'undefined' ? '' : location.pathname}`;
  if (sent.has(key)) return;
  sent.add(key);
  push({kind: 'step', path: location.pathname, funnel, step, ...(item && {item})});
}

/** Pages that are the first step of a funnel. */
const VIEW_STEPS = [
  [/^\/(?:(?:vedic-)?numerology-calculator|numerology-report(?:\/([^/]+))?)\/?$/, 'report'],
  [/^\/consultations\/([^/]+)\/?$/, 'consultation'],
  [/^\/courses\/([^/]+)\/?$/, 'course'],
];

let lastView = '';
/** A page view; the referring site is noted only when it is another website. The same page twice in a row
 *  (React re-running an effect) counts once; moving to another page and back counts again. */
export function trackView(path) {
  if (path === lastView) return;
  lastView = path;
  let referrer;
  try { if (document.referrer && new URL(document.referrer).host !== location.host) referrer = document.referrer; } catch {}
  push({kind: 'view', path, ...(referrer && {referrer})});
  for (const [pattern, funnel] of VIEW_STEPS) {
    const match = pattern.exec(path);
    if (match) track(funnel, 'viewed', funnel === 'report' ? `report-${match[1] || 'full'}` : match[1]);
  }
}

/** A link clicked inside a blog post. */
export const trackClick = (path, target) => push({kind: 'click', path, target});
