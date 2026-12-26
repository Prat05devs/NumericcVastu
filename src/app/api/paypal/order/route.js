import {createPaypalOrder} from '../../../../lib/paypal';
import {requestCurrency} from '../../../../lib/currency';
import {addOnInputs, bindOrder} from '../../../../lib/report/access';
import {limit} from '../../../../lib/rateLimit';

/** Creates a PayPal order for visitors outside India. The amount always comes from the offer catalogue. */
export async function POST(request) {
  const slow = limit(request, 'paypal-order', 15, 10 * 60_000);
  if (slow) return slow;
  let body;
  try { body = await request.json(); } catch { return Response.json({error: 'Invalid request.'}, {status: 400}); }
  if (requestCurrency(request.headers) !== 'USD') return Response.json({error: 'PayPal is for payments from outside India. Please pay with Razorpay.'}, {status: 409});
  try {
    const report = addOnInputs(body?.report);
    const {orderId} = await createPaypalOrder(String(body?.offerId ?? '').slice(0, 60), {withReport: Boolean(report)});
    return Response.json({orderId, ...(report && {binding: bindOrder(orderId, 'complete', report)})});
  } catch (error) {
    return Response.json({error: error.message || 'Could not start the payment.'}, {status: error.status || 500});
  }
}
