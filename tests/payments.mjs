/** The website's payment routes, run for real against a pretend Razorpay, PayPal, back office and notification address. */
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import './support/next.mjs';

Object.assign(process.env, {
  RAZORPAY_KEY_ID: 'rzp_test_abc', RAZORPAY_KEY_SECRET: 'key-secret', RAZORPAY_WEBHOOK_SECRET: 'hook-secret',
  PAYPAL_CLIENT_ID: 'paypal-id', PAYPAL_CLIENT_SECRET: 'paypal-secret',
  SITE_BOOKINGS_SECRET: 'bookings-secret', COMMERCE_API_URL: 'https://api.test', BOOKING_NOTIFY_URL: 'https://notify.test/',
});
for (const level of ['info', 'error']) console[level] = () => {}; // the routes log every event

let bookings = [], notified = 0, paypalCalls = [];
let backOffice = () => ({status: 200});
let paypalOrder = {}, captureAnswer = () => ({status: 201, body: paypalOrder});
globalThis.fetch = async (url, init = {}) => {
  assert(init.signal instanceof AbortSignal, `no time limit on ${url}`);
  const answer = ({status = 200, body = {}}) => new Response(JSON.stringify(body), {status});
  if (url === 'https://api.test/api/v1/internal/bookings') { const booking = JSON.parse(init.body), result = await backOffice(booking); if (result.status === 200) bookings.push(booking); return answer(result); }
  if (url === 'https://notify.test/') { notified++; return answer({}); }
  const path = url.replace('https://api-m.sandbox.paypal.com', '');
  if (path !== url) {
    paypalCalls.push(`${init.method} ${path}`);
    if (path.startsWith('/v1/oauth2')) return answer({body: {access_token: 't'}});
    return answer(path.endsWith('/capture') ? captureAnswer() : {body: paypalOrder});
  }
  throw new Error(`unexpected request to ${url}`);
};

const {POST: webhook} = await import('../src/app/api/razorpay/webhook/route.js');
let events = 0;
/** Sends an event as Razorpay does; the same id again is a repeated delivery. */
async function deliver(event, payload, id = `evt_${++events}`) {
  const raw = JSON.stringify({event, created_at: 1_790_000_000, payload: Object.fromEntries(Object.entries(payload).map(([k, entity]) => [k, {entity}]))});
  const res = await webhook(new Request('https://site.test/api/razorpay/webhook', {method: 'POST', body: raw, headers: {'x-razorpay-event-id': id, 'x-razorpay-signature': createHmac('sha256', 'hook-secret').update(raw).digest('hex')}}));
  return res.status;
}
const reset = () => { bookings = []; notified = 0; backOffice = () => ({status: 200}); };
const payment = {id: 'pay_Test123456', order_id: 'order_Test1', amount: 1499900, currency: 'INR', status: 'captured', notes: []};
const order = {id: 'order_Test1', amount: 1499900, currency: 'INR', notes: {offer: 'Blueprint Session', offer_id: 'consult-blueprint', name: 'Riya', phone: '+91 98765 43210', email: 'riya@example.test'}};

// A paid booking while the back office is restarting: Razorpay is told to send it again, and the repeat records it once.
backOffice = () => ({status: 503});
assert.equal(await deliver('order.paid', {payment, order}, 'evt_paid'), 503);
backOffice = () => { throw new Error('connection refused'); };
assert.equal(await deliver('order.paid', {payment, order}, 'evt_paid'), 503);
assert.equal(notified, 0, 'nobody is told about a booking that is not saved');
backOffice = () => ({status: 200});
assert.equal(await deliver('order.paid', {payment, order}, 'evt_paid'), 200);
assert.equal(await deliver('order.paid', {payment, order}, 'evt_paid'), 200, 'a repeat of a saved event is fine');
assert.deepEqual(bookings.map((b) => [b.paymentStatus, b.providerOrderId, b.amountMinor, b.offerId, b.customer.name]), [['PAID', 'order_Test1', 1499900, 'consult-blueprint', 'Riya']]);
assert.equal(notified, 1);

// The same event again while the first is still being saved: both get the first one's result.
reset();
let release;
backOffice = () => new Promise((resolve) => { release = () => resolve({status: 503}); });
const both = [deliver('order.paid', {payment, order}, 'evt_twice'), deliver('order.paid', {payment, order}, 'evt_twice')];
while (!release) await new Promise((r) => setTimeout(r, 5));
release();
assert.deepEqual(await Promise.all(both), [503, 503]);

// Part of the money back leaves the booking paid; all of it makes it refunded. Refund events come without the order's notes.
reset();
const refund = {id: 'rfnd_1', payment_id: payment.id, amount: 500000};
assert.equal(await deliver('refund.processed', {refund, payment: {...payment, amount_refunded: 500000, refund_status: 'partial'}}), 200);
assert.equal(await deliver('refund.processed', {refund, payment: {...payment, amount_refunded: 1499900, refund_status: 'full', status: 'refunded'}}), 200);
assert.deepEqual(bookings.map((b) => [b.paymentStatus, b.refundedMinor]), [['PAID', 500000], ['REFUNDED', 1499900]]);

// A crystal shop payment on the same account: the back office does not know the order, and Razorpay must not repeat it.
reset();
backOffice = () => ({status: 422});
assert.equal(await deliver('refund.processed', {refund, payment: {...payment, order_id: 'order_Shop1', amount_refunded: 1499900}}), 200);
assert.equal(await deliver('order.paid', {payment, order: {...order, notes: {order: 'NV-1'}}}), 200);
assert.equal((await webhook(new Request('https://site.test/', {method: 'POST', body: '{}', headers: {'x-razorpay-signature': 'wrong'}}))).status, 400);

// PayPal: a second request for an order already paid, or one whose answer got lost, still confirms the booking.
const {capturePaypalOrder, signedCustomId} = await import('../src/lib/paypal.js');
const {reportOffer, getPrice} = await import('../src/data/offers.ts');
const cents = getPrice(reportOffer, 'USD');
const paid = {status: 'COMPLETED', purchase_units: [{payments: {captures: [{id: 'CAP1', status: 'COMPLETED', custom_id: signedCustomId(reportOffer.id, cents), amount: {currency_code: 'USD', value: (cents / 100).toFixed(2)}}]}}]};
paypalOrder = paid;
assert.equal((await capturePaypalOrder('ORDER12345')).verified, true);
captureAnswer = () => ({status: 422, body: {name: 'UNPROCESSABLE_ENTITY', details: [{issue: 'ORDER_ALREADY_CAPTURED'}]}});
paypalCalls = [];
const again = await capturePaypalOrder('ORDER12345');
assert.deepEqual([again.verified, again.captureId], [true, 'CAP1']);
assert(paypalCalls.includes('GET /v2/checkout/orders/ORDER12345'));
captureAnswer = () => { throw new DOMException('no answer', 'TimeoutError'); };
assert.equal((await capturePaypalOrder('ORDER12345')).verified, true, 'the money was taken although the answer got lost');
// Not paid: the visitor hears so, and it is never taken for a payment.
paypalOrder = {status: 'APPROVED', purchase_units: []};
await assert.rejects(capturePaypalOrder('ORDER12345'), /temporarily unavailable/);

// PayPal's booking is tried again until the back office has it, and a refused one is not.
const {recordWithRetries} = await import('../src/lib/bookings.js');
let tries = 0;
reset();
backOffice = () => ({status: ++tries < 3 ? 503 : 200});
await recordWithRetries({providerOrderId: 'ORDER12345'}, [0, 0, 0, 0]);
assert.deepEqual([tries, bookings.length], [3, 1]);
tries = 0;
backOffice = () => { tries++; return {status: 422}; };
await recordWithRetries({providerOrderId: 'ORDER12345'}, [0, 0, 0, 0]);
assert.equal(tries, 1);

// "Already paid?" cannot be used to guess: ten tries, whatever address the visitor claims in X-Forwarded-For.
const {POST: recover} = await import('../src/app/api/report/recover/route.js');
const guess = (n) => recover(new Request('https://site.test/', {method: 'POST', body: '{}', headers: {'x-real-ip': '49.36.1.1', 'x-forwarded-for': `8.8.8.${n}`}}));
for (let n = 1; n <= 10; n++) assert.equal((await guess(n)).status, 404);
assert.equal((await guess(11)).status, 429);

console.log('Payments verified: lost bookings are sent again, part refunds stay paid, PayPal confirms once, guessing is limited.');
