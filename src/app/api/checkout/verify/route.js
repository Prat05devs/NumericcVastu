import {after} from 'next/server';
import {confirmPayment, fetchPaymentWithOrder, paymentMode, verifySignature} from '../../../../lib/razorpay';
import {limit} from '../../../../lib/rateLimit';
import {recordBooking} from '../../../../lib/bookings';
import {reportLink, reportPassFromOrder} from '../../../../lib/report/fromOrder';

/**
 * Confirms a payment really came from Razorpay by checking its signature with the secret key. When the report was
 * added to the booking, its pass is issued here from the paid order's own notes, never from what the browser sends.
 */
export async function POST(request) {
  const slow = limit(request, 'verify', 30, 10 * 60_000);
  if (slow) return slow;
  let body;
  try { body = await request.json(); } catch { return Response.json({verified: false}, {status: 400}); }
  const signed = verifySignature({orderId: body?.razorpay_order_id, paymentId: body?.razorpay_payment_id, signature: body?.razorpay_signature});
  // Signature first, then Razorpay's own record: same order, full amount, payment went through.
  const confirmed = signed ? await confirmPayment(String(body.razorpay_order_id), String(body.razorpay_payment_id)) : false;
  const verified = signed && confirmed !== false;
  const paymentId = String(body.razorpay_payment_id || '');
  // `report` only says whether to look; the order decides whether a report was paid for.
  const pass = signed && confirmed && body.report ? reportPassFromOrder((await fetchPaymentWithOrder(paymentId))?.order, paymentId) : null;
  if (signed && confirmed) after(() => recordBooking({environment: paymentMode() === 'test' ? 'test' : 'live', providerOrderId: body.razorpay_order_id, providerPaymentId: body.razorpay_payment_id, paymentStatus: 'PAID', ...(pass && {reportUrl: reportLink(pass)})}));
  return Response.json({verified, ...(pass && {pass})}, {status: verified ? 200 : 400});
}
