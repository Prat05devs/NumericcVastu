import 'server-only';
import {createHmac, timingSafeEqual} from 'node:crypto';
import {bumpFor, canCheckout, formatPrice, getPrice} from '../data/offers';
import {findOffer} from './razorpay';
import {askGateway} from './gateway';
import {getWebsiteSales} from './sale';
import {orderName, priceToday} from './orderBump';

/**
 * PayPal Checkout (Orders v2) for visitors outside India, who pay in US dollars. Set PAYPAL_CLIENT_ID and
 * PAYPAL_CLIENT_SECRET (developer.paypal.com > Apps & Credentials) in the site's environment variables, and PAYPAL_ENV=live
 * for real payments; anything else uses the PayPal sandbox. As with Razorpay, the sandbox can take every offer,
 * while live payments are accepted only for offers with a confirmed price.
 * The server creates the order from the catalogue price, captures it after the visitor approves, and checks
 * the captured amount against the catalogue before confirming the booking.
 */
const clientId = () => process.env.PAYPAL_CLIENT_ID || '';
const secret = () => process.env.PAYPAL_CLIENT_SECRET || '';
const live = () => process.env.PAYPAL_ENV === 'live';
const api = () => (live() ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const dollars = (cents) => (cents / 100).toFixed(2);
/**
 * The expected amount travels on the PayPal order (custom_id) so the capture can be checked even if a sale ends while
 * the visitor pays. Anyone with the public client ID can create a PayPal order in a browser, so the amount is signed
 * with a key derived from the secret: an order not created by this server, or with a changed amount, never verifies.
 */
const signKey = () => createHmac('sha256', secret()).update('nv-paypal-custom-id').digest();
const sign = (offerId, cents) => createHmac('sha256', signKey()).update(`${offerId}|${cents}`).digest('base64url').slice(0, 32);
export function signedCustomId(offerId, cents) { return `${offerId}|${cents}|${sign(offerId, cents)}`; }
export function readCustomId(customId) {
  const [offerId, cents, sig] = String(customId || '').split('|');
  if (!offerId || !/^\d+$/.test(cents || '') || !sig || !secret()) return null;
  const a = Buffer.from(sign(offerId, cents)), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b) ? {offerId, cents: Number(cents)} : null;
}
const unavailable = () => Object.assign(new Error('PayPal is temporarily unavailable. Please try again shortly, or send your booking on WhatsApp.'), {status: 502});

export function paypalPayment(offer) {
  const mode = !clientId() || !secret() ? 'off' : live() ? 'live' : 'test';
  if (!offer?.active) return {enabled: false, mode, reason: 'This offering is not currently available.'};
  if (mode === 'off') return {enabled: false, mode, reason: 'PayPal is being set up.'};
  if (mode === 'live' && !canCheckout(offer)) return {enabled: false, mode, reason: 'The fee for this offering is being confirmed.'};
  return {enabled: true, mode, clientId: clientId(), reason: ''};
}

async function request(path, init) {
  const {ok, status, data} = await askGateway(`${api()}${path}`, init);
  // Never show gateway internals to visitors; keep them in the server log for the site owner.
  if (!ok) { console.error('PayPal request failed', path, status, data?.name ?? data?.error, data?.details?.[0]?.issue); throw unavailable(); }
  return data;
}
async function call(method, path, body) {
  const token = await request('/v1/oauth2/token', {method: 'POST', headers: {Authorization: `Basic ${Buffer.from(`${clientId()}:${secret()}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=client_credentials'});
  return request(path, {method, headers: {Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
}

/** withReport: the buyer adds the report to a booking (lib/orderBump.js); the signed id then names both items. */
export async function createPaypalOrder(offerId, {withReport = false} = {}) {
  const offer = findOffer(offerId);
  const state = paypalPayment(offer);
  if (!state.enabled) throw Object.assign(new Error(state.reason), {status: 409});
  // A running sale applies to dollar payments too; the expected amount travels with the order (custom_id) so the
  // capture is checked against exactly what was offered, even if the sale ends while the visitor is paying.
  const bump = withReport ? bumpFor(offer) : null;
  if (withReport && !bump) throw Object.assign(new Error('This add-on is not available with this booking.'), {status: 409});
  const sales = await getWebsiteSales();
  const cents = priceToday(offer, 'USD', sales).amountMinor + (bump ? priceToday(bump, 'USD', sales).amountMinor : 0);
  const order = await call('POST', '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{reference_id: offer.id, custom_id: signedCustomId(bump ? `${offer.id}+${bump.id}` : offer.id, cents), description: orderName(offer, bump).slice(0, 127), amount: {currency_code: 'USD', value: dollars(cents)}}],
    application_context: {brand_name: 'NumericcVaastu', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW'},
  });
  return {orderId: order.id, cents};
}

/** Captures an approved order. `verified` is true only when PayPal completed the exact catalogue amount in USD. */
export async function capturePaypalOrder(orderId) {
  if (!/^[A-Z0-9]{8,40}$/.test(orderId)) throw Object.assign(new Error('Invalid order.'), {status: 400});
  const path = `/v2/checkout/orders/${orderId}`;
  // PayPal takes the money once. If this is the second request, or the first answer got lost, the order says it is done.
  const data = await call('POST', `${path}/capture`).catch(async (error) => {
    const order = await call('GET', path);
    if (order.status !== 'COMPLETED') throw error;
    return order;
  });
  const capture = data.purchase_units?.[0]?.payments?.captures?.[0];
  const signed = readCustomId(capture?.custom_id ?? data.purchase_units?.[0]?.custom_id);
  const [offerId, bumpId] = (signed?.offerId || '').split('+');
  const offer = findOffer(offerId), bump = bumpId ? findOffer(bumpId) : null;
  // Verified only when: the order was created by this server (signature), PayPal completed it, and the captured
  // amount is exactly the signed amount in USD, which can never exceed the catalogue price.
  const verified = Boolean(offer && signed.cents > 0 && signed.cents <= getPrice(offer, 'USD') + (bump ? getPrice(bump, 'USD') : 0) && data.status === 'COMPLETED' && capture?.status === 'COMPLETED' && capture.amount?.currency_code === 'USD' && capture.amount.value === dollars(signed.cents));
  if (!verified) console.error('PayPal capture needs checking', orderId, data.status, capture?.status, capture?.amount);
  return {verified, captureId: capture?.id || '', offer, bump, amount: capture?.amount?.value || '', priceLabel: offer ? formatPrice(offer, undefined, 'USD') : '', payerEmail: data.payer?.email_address || ''};
}
