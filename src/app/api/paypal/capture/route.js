import {after} from 'next/server';
import {capturePaypalOrder} from '../../../../lib/paypal';
import {notifyBooking} from '../../../../lib/notify';
import {bookingOffer, recordWithRetries} from '../../../../lib/bookings';
import {bumpDetails, orderName} from '../../../../lib/orderBump';
import {addOnInputs, checkBinding, issuePass} from '../../../../lib/report/access';
import {reportLink} from '../../../../lib/report/fromOrder';
import {limit} from '../../../../lib/rateLimit';

const clean = (v, max = 500) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

/**
 * Captures an approved PayPal order and forwards the booking to BOOKING_NOTIFY_URL. PayPal keeps no booking
 * details, so the visitor's details travel with this request; the payment itself is checked with PayPal. The details
 * of a report added to the booking must match the ones the order was created with, checked before money is taken.
 */
export async function POST(request) {
  const slow = limit(request, 'paypal-capture', 20, 10 * 60_000);
  if (slow) return slow;
  let body;
  try { body = await request.json(); } catch { return Response.json({verified: false}, {status: 400}); }
  try {
    const orderId = clean(body?.orderId, 40);
    const report = addOnInputs(body?.report);
    if (report && !checkBinding(orderId, 'complete', report, body?.binding)) return Response.json({verified: false, error: 'This payment does not match the report details. No money was taken.'}, {status: 400});
    const result = await capturePaypalOrder(orderId);
    const pass = result.verified && result.bump && report ? issuePass({inputs: report, orderId, paymentId: result.captureId, currency: 'USD'}) : null;
    const customer = {name: clean(body?.customer?.name, 80), email: clean(body?.customer?.email, 120), phone: clean(body?.customer?.phone, 20), city: clean(body?.customer?.city, 60)};
    const details = {...Object.fromEntries(Object.entries(body?.details || {}).slice(0, 40).map(([k, v]) => [clean(k, 40), clean(v)])), ...(result.bump && report && bumpDetails(result.bump, report))};
    await notifyBooking({event: result.verified ? 'paypal.capture.completed' : 'paypal.capture.check', createdAt: new Date().toISOString(), offer: result.offer ? orderName(result.offer, result.bump) : '', offerId: result.offer?.id || '', amount: Number(result.amount) || 0, currency: 'USD', status: result.verified ? 'captured' : 'check', paymentId: result.captureId, orderId, method: 'paypal', customer: {...customer, email: customer.email || result.payerEmail}, details});
    if (result.verified && result.offer) after(() => recordWithRetries({...bookingOffer(result.offer, 'USD', Math.round(Number(result.amount) * 100), result.bump), provider: 'paypal', environment: process.env.PAYPAL_ENV === 'live' ? 'live' : 'test', providerOrderId: orderId, providerPaymentId: result.captureId, paymentStatus: 'PAID', customer: {...customer, email: customer.email || result.payerEmail}, details, ...(pass && {reportUrl: reportLink(pass)})}));
    return Response.json({verified: result.verified, captureId: result.captureId, ...(pass && {pass})}, {status: result.verified ? 200 : 400});
  } catch (error) {
    return Response.json({verified: false, error: error.message}, {status: error.status || 500});
  }
}
