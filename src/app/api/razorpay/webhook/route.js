import {fetchPaymentWithOrder, findOffer, paymentMode, verifyWebhook, summariseEvent} from '../../../../lib/razorpay';
import {bumpDetails, readBumpNote} from '../../../../lib/orderBump';
import {reportLinkFromOrder} from '../../../../lib/report/fromOrder';
import {customerKey} from '../../../../lib/coupons';
import {bookingOffer, recordBooking} from '../../../../lib/bookings';
import {notifyBooking} from '../../../../lib/notify';

/**
 * Razorpay webhook: the server-to-server record of a payment, delivered even if the visitor closes the tab.
 * Configure in Razorpay Dashboard > Account & Settings > Webhooks:
 *   URL      https://<your domain>/api/razorpay/webhook
 *   Secret   the same value as RAZORPAY_WEBHOOK_SECRET
 *   Events   payment.captured, payment.failed, order.paid, refund.processed
 * Optional: set BOOKING_NOTIFY_URL (a Google Apps Script web app, Zapier or Make "catch hook") to receive a
 * JSON summary of every event, e.g. to add a row to a Google Sheet or email Adarshh's team.
 * Razorpay keeps the full payment and order history (with the booking details stored as order notes). Each event
 * also updates the booking in Admin → Website bookings (lib/bookings.js), so a payment is recorded even when the
 * visitor closes the tab before returning to the site. While the back office cannot be reached, the answer is an error,
 * so Razorpay sends the event again (for 24 hours).
 */
const deliveries = new Map(); // event id → {at, saved}: a repeated delivery waits for the first one's result
const HANDLED = new Set(['payment.captured', 'payment.failed', 'order.paid', 'refund.processed', 'refund.failed', 'payment.authorized']);
const STATUS = {'payment.captured': 'PAID', 'order.paid': 'PAID', 'payment.failed': 'FAILED', 'refund.processed': 'REFUNDED'};

export async function POST(request) {
  const raw = await request.text();
  if (!verifyWebhook(raw, request.headers.get('x-razorpay-signature'))) {
    return Response.json({ok: false, error: 'Invalid signature'}, {status: 400});
  }
  let event;
  try { event = JSON.parse(raw); } catch { return Response.json({ok: false, error: 'Invalid JSON'}, {status: 400}); }
  if (!HANDLED.has(event.event)) return Response.json({ok: true, ignored: event.event});

  const eventId = request.headers.get('x-razorpay-event-id') || `${event.event}:${event.created_at}:${event?.payload?.payment?.entity?.id || ''}`;
  for (const [id, {at}] of deliveries) if (Date.now() - at > 86400000) deliveries.delete(id);
  const earlier = deliveries.get(eventId);
  const delivery = earlier ?? {at: Date.now(), saved: handle(eventId, event).catch((error) => { console.error('Razorpay webhook failed', eventId, error); return false; })};
  deliveries.set(eventId, delivery);
  if (await delivery.saved) return Response.json({ok: true, ...(earlier && {duplicate: true})});
  deliveries.delete(eventId);
  return Response.json({ok: false, error: 'Not recorded yet. Please send this event again.'}, {status: 503});
}

/** Records the event in the back office, then tells BOOKING_NOTIFY_URL. False: not saved, so it must be sent again. */
async function handle(eventId, event) {
  const summary = summariseEvent(event);
  console.info('Razorpay webhook', summary.event, summary.paymentId || summary.orderId, summary.offer, summary.amount);
  const booking = await bookingFrom(event, summary);
  if (booking && !await recordBooking(booking)) return false;
  await notifyBooking({eventId, ...summary});
  return true;
}

/** What the event changes in Admin → Website bookings, or null for nothing. */
async function bookingFrom(event, summary) {
  if (!STATUS[event.event] || !summary.orderId) return null;
  // Part of the money given back: the booking stays paid, and the back office shows how much was refunded.
  const status = STATUS[event.event] === 'REFUNDED' && summary.refunded < summary.amount ? 'PAID' : STATUS[event.event];
  const booking = {
    provider: 'razorpay', environment: paymentMode() === 'test' ? 'test' : 'live', providerOrderId: summary.orderId,
    ...(summary.paymentId && {providerPaymentId: summary.paymentId}), paymentStatus: status,
    ...(summary.refunded > 0 && {refundedMinor: Math.round(summary.refunded * 100)}),
    ...(status === 'FAILED' && summary.error && {failureReason: summary.error.slice(0, 300)}),
  };
  const offer = findOffer(summary.offerId);
  // Refunds and failures often arrive without the order's notes; the back office finds the booking by its order id and
  // refuses the crystal shop's orders on the same Razorpay account, which the shop records itself. A paid order needs
  // its notes for the confirmation email, and order.paid always brings them.
  if (!offer) return STATUS[event.event] === 'PAID' ? null : booking;
  const {offer: _o, offer_id: _id, name: _n, phone: _p, email: _e, city: _c, coupon, discount, add_on: addOn, report, others: _others, ...details} = summary.details;
  const bump = addOn ? findOffer(addOn) : null;
  if (bump) Object.assign(details, bumpDetails(bump, readBumpNote(report)));
  // A report bought by someone who closed the tab still gets its link in the confirmation email.
  const reportUrl = status === 'PAID' && (offer.kind === 'report' || bump) && summary.paymentId
    ? reportLinkFromOrder(event.payload.order?.entity ?? (await fetchPaymentWithOrder(summary.paymentId))?.order, summary.paymentId) : null;
  return {
    ...bookingOffer(offer, summary.currency === 'USD' ? 'USD' : 'INR', Math.round(summary.amount * 100), bump), ...booking,
    customer: summary.customer, details: Object.fromEntries(Object.entries(details).map(([k, v]) => [k, String(v)])),
    ...(coupon && {couponCode: String(coupon), discountMinor: Math.round(Number(discount || 0) * 100)}),
    ...(customerKey(summary.customer.phone) && {customerKey: customerKey(summary.customer.phone)}),
    ...(reportUrl && {reportUrl}),
  };
}
