import 'server-only';
import {orderName} from './orderBump';

/**
 * Records course, consultation and report bookings in the commerce database, where staff see them under
 * Admin → Website bookings (admin.numericcvaastu.com/admin/bookings). Razorpay stays the payment record; this is
 * the working list. It never blocks or fails a payment: errors are logged, and the webhook repeats the update until it
 * is saved. Needs SITE_BOOKINGS_SECRET (the same value as the API app's) and optionally COMMERCE_API_URL.
 */
export const apiUrl = () => (process.env.COMMERCE_API_URL || 'https://api.numericcvaastu.com').replace(/\/+$/, '');

/** Returns false when the booking is not saved but could be later (the API is restarting, or its secret is wrong). */
export async function recordBooking(booking) {
  const secret = process.env.SITE_BOOKINGS_SECRET;
  if (!secret) return true;
  try {
    const res = await fetch(`${apiUrl()}/api/v1/internal/bookings`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: `Bearer ${secret}`},
      body: JSON.stringify(booking),
      signal: AbortSignal.timeout(15000), // the API app may be waking from sleep
    });
    if (res.ok) return true;
    console.error('Booking not recorded', res.status, booking.providerOrderId, (await res.text()).slice(0, 300));
    return res.status === 422; // the API read it and refused it: the same booking would be refused again
  } catch (error) {
    console.error('Booking not recorded', booking.providerOrderId, error?.message);
    return false;
  }
}

/** For PayPal, which has no webhook here to repeat the update: tries again after 30 seconds, 2 and 10 minutes. */
export async function recordWithRetries(booking, waits = [0, 30, 120, 600]) {
  for (const seconds of waits) {
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
    if (await recordBooking(booking)) return;
  }
  console.error('Booking given up', booking.provider, booking.providerOrderId);
}

/** The booking fields for an offer (and its add-on, if one was bought) at a given amount. */
export const bookingOffer = (offer, currency, amountMinor, bump) => ({offerId: offer.id, offerName: orderName(offer, bump), kind: offer.kind, currency, amountMinor});
