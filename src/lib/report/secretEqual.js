import {timingSafeEqual} from 'node:crypto';
export function safeSecretEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}
/** True when a request comes from the back office (commerce API), which sends `Authorization: Bearer SITE_BOOKINGS_SECRET`. */
export function fromBackOffice(request) {
  const secret = process.env.SITE_BOOKINGS_SECRET;
  return Boolean(secret) && safeSecretEqual(request.headers.get('authorization') || '', `Bearer ${secret}`);
}
