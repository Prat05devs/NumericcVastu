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
const razorpayOrders = new Map(), razorpayPayments = new Map(), paypalBodies = [];
let paypalOrder = {}, captureAnswer = () => ({status: 201, body: paypalOrder});
globalThis.fetch = async (url, init = {}) => {
  assert(init.signal instanceof AbortSignal, `no time limit on ${url}`);
  const answer = ({status = 200, body = {}}) => new Response(JSON.stringify(body), {status});
  if (url === 'https://api.test/api/v1/internal/bookings') { const booking = JSON.parse(init.body), result = await backOffice(booking); if (result.status === 200) bookings.push(booking); return answer(result); }
  if (url === 'https://notify.test/') { notified++; return answer({}); }
  if (url.startsWith('https://api.razorpay.com/v1/')) {
    const [kind, id] = url.replace('https://api.razorpay.com/v1/', '').split('/');
    if (init.method === 'POST') { const made = {id: `order_Report${razorpayOrders.size}`, ...JSON.parse(init.body)}; razorpayOrders.set(made.id, made); return answer({body: made}); }
    const found = (kind === 'orders' ? razorpayOrders : razorpayPayments).get(id);
    return answer(found ? {body: found} : {status: 404});
  }
  const path = url.replace('https://api-m.sandbox.paypal.com', '');
  if (path !== url) {
    paypalCalls.push(`${init.method} ${path}`);
    if (path === '/v2/checkout/orders') paypalBodies.push(JSON.parse(init.body));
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

// Every report on sale, paid through Razorpay and PayPal: the payment opens the report that was ordered and no other.
const {reportOffers} = await import('../src/data/offers.ts');
const {readPass} = await import('../src/lib/report/access.js');
const route = async (path) => { const {POST} = await import(`../src/app/api/report/${path}/route.js`); return async (body, headers = {}) => { const res = await POST(new Request('https://site.test/', {method: 'POST', body: JSON.stringify(body), headers: {'x-real-ip': `49.36.2.${++visitor}`, ...headers}})); return {status: res.status, ...await res.json()}; }; };
let visitor = 0;
const [startOrder, openReport, findReport, startPaypal, takePaypal] = await Promise.all(['order', 'access', 'recover', 'paypal/order', 'paypal/capture'].map(route));
const buyer = {name: 'Priya Sharma', dob: '1990-05-23', gender: 'female', phone: '+91 98765 43210', partnerDob: '', relationshipStatus: 'single', whatsapp: '+91 91234 56789'};
const FORMS = {complete: buyer, 'year-2027': buyer, name: {...buyer, phone: undefined, otherNames: ['Priyaa Sharma', 'Priya Sharmaa']}, mobile: {...buyer, otherPhones: ['9876543211', '9876543212']}};
const sign = (orderId, paymentId) => createHmac('sha256', 'key-secret').update(`${orderId}|${paymentId}`).digest('hex');
const paypalPaid = (offer, cents = offer.priceUsdCents) => ({status: 'COMPLETED', purchase_units: [{payments: {captures: [{id: 'CAPTURE1', status: 'COMPLETED', custom_id: signedCustomId(offer.id, cents), amount: {currency_code: 'USD', value: (cents / 100).toFixed(2)}}]}}]});
captureAnswer = () => ({status: 201, body: paypalOrder});
assert.deepEqual(reportOffers.map((o) => o.report), Object.keys(FORMS));
for (const offer of reportOffers) {
  const kind = offer.report, inputs = FORMS[kind], other = Object.keys(FORMS).find((k) => k !== kind && k !== 'name');
  reset();
  const order = await startOrder({kind, ...inputs}, {'x-vercel-ip-country': 'IN'});
  assert.equal(order.status, 200, order.error);
  const made = razorpayOrders.get(order.orderId);
  assert.deepEqual([made.amount, made.currency, made.notes.offer_id], [offer.pricePaise, 'INR', offer.id]);
  const paymentId = `pay_${kind.replaceAll('-', '')}123`;
  razorpayPayments.set(paymentId, {id: paymentId, order_id: order.orderId, amount: made.amount, currency: 'INR', status: 'captured', contact: '+919123456789'});
  const answer = {razorpay_order_id: order.orderId, razorpay_payment_id: paymentId, razorpay_signature: sign(order.orderId, paymentId), binding: order.binding, currency: 'INR', kind, inputs};
  const opened = readPass((await openReport(answer)).pass);
  assert.deepEqual([opened.kind, opened.inputs.name, opened.paymentId], [kind, 'Priya Sharma', paymentId]);
  assert.deepEqual([opened.inputs.otherNames, opened.inputs.otherPhones], [inputs.otherNames, inputs.otherPhones]);
  // The same payment for another report, other details, or without Razorpay's signature.
  for (const wrong of [{kind: other, inputs: FORMS[other]}, {inputs: {...inputs, dob: '1991-05-23'}}, {razorpay_signature: 'x'}, {binding: 'x'}]) assert.equal((await openReport({...answer, ...wrong})).pass, undefined, `${kind} opened with ${JSON.stringify(wrong)}`);
  // On another device, from Razorpay's own record; the back office gets the sale under its own offer.
  const back = readPass((await findReport({paymentId, phone: '9123456789'})).pass);
  assert.deepEqual([back.kind, back.inputs], [kind, opened.inputs]);
  assert.equal(await deliver('order.paid', {payment: razorpayPayments.get(paymentId), order: made}), 200);
  assert.deepEqual([bookings.at(-1).offerId, bookings.at(-1).kind, bookings.at(-1).amountMinor, bookings.at(-1).paymentStatus, bookings.at(-1).details.others], [offer.id, 'report', offer.pricePaise, 'PAID', undefined]);

  // Abroad, in dollars.
  const abroad = {'x-vercel-ip-country': 'US'};
  paypalOrder = {id: 'PAYPAL12345'};
  const started = await startPaypal({kind, ...inputs}, abroad);
  assert.equal(started.status, 200, started.error);
  assert.equal(paypalBodies.at(-1).purchase_units[0].amount.value, (offer.priceUsdCents / 100).toFixed(2));
  assert.equal((await startPaypal({kind, ...inputs}, {'x-vercel-ip-country': 'IN'})).status, 409, 'rupees in India');
  const approve = {orderId: started.orderId, binding: started.binding, kind, inputs, whatsapp: buyer.whatsapp};
  paypalOrder = paypalPaid(offer);
  assert.equal(readPass((await takePaypal(approve, abroad)).pass).kind, kind);
  assert.equal((await takePaypal({...approve, kind: other, inputs: FORMS[other]}, abroad)).pass, undefined);
  // An order that paid for a different report never opens this one, even with a valid binding.
  paypalOrder = paypalPaid(reportOffers.find((o) => o !== offer));
  assert.equal((await takePaypal(approve, abroad)).pass, undefined);
}
for (const body of [{kind: 'compatibility', ...buyer}, {kind: 'constructor', ...buyer}, {kind: 'name', ...FORMS.name, otherNames: 'a,b,c,d,e,f'}, {kind: 'name', ...FORMS.name, otherNames: ['x'.repeat(41)]}, {kind: 'mobile', ...buyer, phone: ''}]) assert.equal((await startOrder(body, {'x-vercel-ip-country': 'IN'})).status, 400);

// "Already paid?" cannot be used to guess: ten tries, whatever address the visitor claims in X-Forwarded-For.
const {POST: recover} = await import('../src/app/api/report/recover/route.js');
const guess = (n) => recover(new Request('https://site.test/', {method: 'POST', body: '{}', headers: {'x-real-ip': '49.36.1.1', 'x-forwarded-for': `8.8.8.${n}`}}));
for (let n = 1; n <= 10; n++) assert.equal((await guess(n)).status, 404);
assert.equal((await guess(11)).status, 429);

console.log('Payments verified: lost bookings are sent again, part refunds stay paid, PayPal confirms once, each report opens only with its own payment, guessing is limited.');
