import {createOrder} from '../../../../lib/razorpay';
import {requestCurrency} from '../../../../lib/currency';
import {reportOfferFor} from '../../../../data/offers';
import {bindOrder, reportInputs} from '../../../../lib/report/access';
import {reportDetails} from '../../../../lib/report/fromOrder';
import {limit} from '../../../../lib/rateLimit';

/** Starts the payment for one report (`kind`; the complete one by default). The price comes from the catalogue, never from the request. */
export async function POST(request) {
  const slow = limit(request, 'report-order', 15, 10 * 60_000);
  if (slow) return slow;
  let body;
  try { body = await request.json(); } catch { return Response.json({error: 'Invalid request.'}, {status: 400}); }
  try {
    const kind = body?.kind || 'complete', offer = reportOfferFor(kind);
    if (!offer) return Response.json({error: 'Choose a report.'}, {status: 400});
    const inputs = reportInputs(kind, body, {strict: true});
    const email = String(body?.email ?? '').trim().slice(0, 120);
    // The buyer's own WhatsApp number, for contact; the phone in the reading can be someone else's.
    const whatsapp = String(body?.whatsapp ?? '').trim().slice(0, 20);
    if (!/^\+?[0-9 ]{10,15}$/.test(whatsapp)) return Response.json({error: 'Please enter your WhatsApp number, for example +91 98765 43210.'}, {status: 400});
    const order = await createOrder({
      offerId: offer.id, currency: requestCurrency(request.headers),
      customer: {name: inputs.name, email: /^\S+@\S+\.\S+$/.test(email) ? email : '', phone: whatsapp, city: ''},
      couponCode: body?.couponCode, report: inputs, details: reportDetails(inputs, body?.updates),
    });
    return Response.json({...order, binding: bindOrder(order.orderId, kind, inputs)});
  } catch (error) {
    return Response.json({error: error.message || 'Could not start the payment.'}, {status: error.status || 500});
  }
}
