import {DELIVERY_TIME, deliveryWindow, formatInr, type IndianAddress} from '@sc/contracts';
import {env} from '../config/env.js';
import {orderMailToken} from '../lib/crypto.js';
import {prisma} from '../lib/db.js';
import {esc, sendStyled, type MailBlock} from '../lib/mail-layout.js';
import {getSetting} from '../lib/settings.js';
import {openReports} from './numerology-reports.js';
import {courierTrackingUrl} from '../providers/shipping/manual.js';

/** Emails for crystal shop orders: the reminder to pay, the receipt, the dispatch notice with the tracking ID, later updates, and what the team needs to know. */
export const day = (d: Date) => new Intl.DateTimeFormat('en-IN', {day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata'}).format(d);
const clock = (d: Date) => new Intl.DateTimeFormat('en-IN', {hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'}).format(d);
/** Opens the order, its receipt and its tracking without signing in. */
const orderLink = (id: string) => `${env().APP_BASE_URL}/orders/${id}?t=${orderMailToken(id)}`;

async function load(orderId: string) {
  const o = await prisma.order.findUnique({where: {id: orderId}, include: {lines: true, addresses: true, payments: true, reports: true}});
  if (!o) return null;
  const a = (o.addresses.find((x) => x.type === 'SHIPPING')?.snapshotJson ?? {}) as Partial<IndianAddress>;
  return {
    ...o, address: a, hello: `Namaste ${esc(a.fullName?.split(' ')[0] || 'there')},`,
    addressText: [a.fullName, a.line1, a.line2, a.locality && `Landmark: ${a.locality}`, [a.city, a.state, a.postalCode].filter(Boolean).join(', ')].filter(Boolean).map((x) => esc(String(x))).join('<br>'),
    items: o.lines.map((l) => ({label: `${esc(l.titleSnapshot)} × ${l.qty}`, value: formatInr(l.unitPricePaise * BigInt(l.qty))})),
    reports: openReports(o).map((r) => ({...r, label: esc(r.title), value: formatInr(r.pricePaise)})),
    paymentId: o.payments.find((p) => p.status === 'CAPTURED')?.providerPaymentId ?? null,
  };
}
type Loaded = NonNullable<Awaited<ReturnType<typeof load>>>;

function receipt(o: Loaded): MailBlock {
  const money = (label: string, paise: bigint, sign = '') => (paise > 0n ? [{label, value: `${sign}${formatInr(paise)}`}] : []);
  return {rows: [...o.items, ...o.reports, ...money('Discount', o.discountPaise, '−'), {label: 'Delivery', value: o.shippingPaise > 0n ? formatInr(o.shippingPaise) : 'Included'},
    ...(o.taxMode === 'EXCLUSIVE' ? money('Tax', o.taxPaise) : []), {label: 'Total paid', value: formatInr(o.totalPaise), strong: true}]};
}

/** Sent once, only while the order can still be paid. Nothing goes out if it was paid, cancelled or has lapsed. */
export async function orderUnpaidMail(orderId: string) {
  const o = await load(orderId);
  if (!o || !['AWAITING_PAYMENT', 'PAYMENT_FAILED'].includes(o.status) || o.paymentDueAt <= new Date()) return;
  await sendStyled({to: o.email, title: 'Your order is saved. Only the payment is left.', subject: `Order ${o.publicCode}: finish your payment`, tag: 'order_unpaid', button: {label: `Pay ${formatInr(o.totalPaise)}`, href: orderLink(o.id)}, blocks: [
    o.hello, `Your order <b>${esc(o.publicCode)}</b> has not been paid yet. We are keeping it for you until ${clock(o.paymentDueAt)} on ${day(o.paymentDueAt)}.`,
    {rows: [...o.items, ...o.reports, {label: 'Total, with delivery', value: formatInr(o.totalPaise), strong: true}]},
    `Trouble paying, or a question first? Ask us on WhatsApp or by replying here. If you have changed your mind, you need not do anything; the order closes by itself.`]});
}

/** The receipt, sent when the money arrives. While the team still has to check the order, it promises no delivery. */
export async function orderPaidMail(orderId: string) {
  const o = await load(orderId);
  if (!o) return;
  const checking = o.status === 'PAID_REVIEW';
  const seller = await getSetting('invoice');
  const {from, to} = deliveryWindow(o.paidAt ?? o.createdAt);
  await sendStyled({to: o.email, tag: 'order_paid', button: {label: 'View your order', href: orderLink(o.id)},
    title: checking ? 'We have received your payment and are checking your order.' : 'Thank you. Your order is confirmed.',
    subject: checking ? `Order ${o.publicCode}: payment received, we are checking your order` : `Order ${o.publicCode} confirmed: your receipt`, blocks: [
    o.hello, `We have received your payment. This email is your receipt.`,
    `<b>Order ${esc(o.publicCode)}</b> · ${day(o.paidAt ?? o.createdAt)}${o.paymentId ? `<br>Payment ID: ${esc(o.paymentId)}` : ''}`,
    receipt(o),
    ...o.reports.map((r) => (r.link ? `<b>Your ${r.label} is ready.</b><br><a href="${esc(r.link)}" style="color:#4a1f7a">Open my report</a>, in English or Hindi. You can also open it from your order page.` : `Your <b>${r.label}</b> opens from your order page once we have checked your order.`)),
    ...(seller ? [`Sold by ${esc(seller.sellerLegalName)}, ${esc(seller.address)}${seller.gstin ? `<br>GSTIN: ${esc(seller.gstin)}` : ''}`] : []),
    `<b>Delivering to</b><br>${o.addressText}`,
    checking ? '<b>What happens next:</b> your payment reached us after the time we could keep your items for you, so we are checking that we still have them. We will write to you shortly. If we cannot send your order, you get all your money back.'
      : `<b>What happens next:</b> ${o.customRequestId ? 'we now make your watch, in the time written in your quotation.' : `your order arrives in ${DELIVERY_TIME}, between ${day(from)} and ${day(to)}.`} We will email you the courier’s name and your tracking ID as soon as it is dispatched.`]});
}

export async function orderShippedMail(orderId: string, courier: string, trackingNo: string) {
  const o = await load(orderId);
  if (!o) return;
  const link = await courierTrackingUrl(courier, trackingNo);
  await sendStyled({to: o.email, title: 'Your order has been dispatched', subject: `Order ${o.publicCode} dispatched: tracking ID ${trackingNo}`, tag: 'order_shipped', button: link ? {label: `Track on ${courier}`, href: link} : {label: 'View your order', href: orderLink(o.id)}, blocks: [
    o.hello, `Your order <b>${esc(o.publicCode)}</b> is on its way.`,
    {rows: [{label: 'Courier', value: esc(courier)}, {label: 'Tracking ID', value: esc(trackingNo), strong: true}, ...(o.customRequestId ? [] : [{label: 'Expected by', value: day(deliveryWindow(o.paidAt ?? o.createdAt).to)}])]},
    link ? `Use the button below to open ${esc(courier)}’s website. If it asks for a number, enter the tracking ID above.` : `Enter the tracking ID above on ${esc(courier)}’s website to follow your parcel.`,
    'New parcels can take a day to appear on the courier’s website.',
    `<b>In this order</b><br>${o.items.map((i) => i.label).join('<br>')}`,
    `See your order and receipt any time: <a href="${esc(orderLink(o.id))}" style="color:#4a1f7a">open my order</a>.`]});
}

/** Short updates that only need the order number and a link. */
export async function orderUpdateMail(orderId: string, m: {title: (code: string) => string; line: (code: string) => string; button: string; tag: string}) {
  const o = await load(orderId);
  if (!o) return;
  await sendStyled({to: o.email, title: m.title(o.publicCode), tag: m.tag, button: {label: m.button, href: orderLink(o.id)}, blocks: [o.hello, m.line(esc(o.publicCode))]});
}

/** Tells the team what to order from the supplier, and where it goes. */
export async function orderTeamMail(orderId: string) {
  const to = env().TEAM_EMAIL;
  const o = await load(orderId);
  if (!to || !o) return;
  const title = o.status === 'PAID_REVIEW' ? 'Check stock first: new shop order' : 'New shop order';
  await sendStyled({to, title, subject: `${title} ${o.publicCode} · ${formatInr(o.totalPaise)} · ${o.address.fullName ?? ''}`.trim(), tag: 'order_team', replyTo: o.email, button: {label: 'Open the order', href: `${env().APP_BASE_URL}/admin/orders/${o.id}`}, blocks: [
    `<b>${esc(o.publicCode)}</b>${o.status === 'PAID_REVIEW' ? '<br>This payment arrived after the items were no longer kept for the buyer. Approve the order if you can send it, or refund it.' : ''}`,
    {rows: [...o.lines.map((l) => ({label: `${esc(l.titleSnapshot)}<br>${esc(l.skuSnapshot)}`, value: `× ${l.qty}`})), ...o.reports.map((r) => ({label: `${r.label}<br>PDF, sent to the buyer automatically`, value: '× 1'})), {label: 'Total paid', value: formatInr(o.totalPaise), strong: true}]},
    `<b>Send to</b><br>${o.addressText}<br>${esc(o.address.phone ?? '')}<br>${esc(o.email)}`,
    'When the supplier sends the tracking IDs, upload the sheet under Shop orders → Send tracking IDs.']});
}

/** Things only a person can settle. Each says what happened and what to do; the button opens the order. */
const ALERTS: Record<string, {title: string; todo: string}> = {
  CANCELLATION_REQUESTED: {title: 'Buyer asks to cancel', todo: 'The buyer asked us to cancel this paid order. Please do not send it. Refund it from the order page, or write to the buyer if the parcel has already left.'},
  DUPLICATE_CAPTURE: {title: 'Buyer paid twice', todo: 'A second payment arrived for an order that was already paid. Give it back in the Razorpay or PayPal dashboard, using the payment ID below.'},
  AMOUNT_MISMATCH: {title: 'Amount paid is not the order total', todo: 'Please do not send this order. Compare the payment with the order, then refund it from the order page.'},
  REFUND_FAILED: {title: 'Refund did not go through', todo: 'The buyer has not received the money. Please try the refund again from the order page.'},
  SHIPMENT_FAILED: {title: 'Courier could not deliver', todo: 'Please call the buyer and agree a new delivery with the courier.'},
  SHIPMENT_RETURNED: {title: 'Parcel is coming back', todo: 'The courier is returning this parcel. Please ask the buyer whether to send it again or refund it.'},
};
export async function orderAlertMail(p: Record<string, unknown>) {
  const to = env().TEAM_EMAIL;
  const alert = ALERTS[String(p['kind'])];
  const o = alert && p['orderId'] ? await load(String(p['orderId'])) : null;
  if (!to || !alert || !o) return;
  const row = (label: string, value: unknown) => (value ? [{label, value: esc(String(value))}] : []);
  await sendStyled({to, title: alert.title, subject: `${alert.title}: order ${o.publicCode}`, tag: 'order_alert', replyTo: o.email, button: {label: 'Open the order', href: `${env().APP_BASE_URL}/admin/orders/${o.id}`}, blocks: [
    alert.todo,
    {rows: [...row('Order', o.publicCode), {label: 'Order total', value: formatInr(o.totalPaise)}, ...row('Payment ID', p['providerPaymentId']), ...row('Amount', p['amountMinor'] && `${(Number(p['amountMinor']) / 100).toFixed(2)} ${String(p['currency'])}`), ...row('Reason', p['reason']), ...row('Buyer', `${o.address.fullName ?? ''} ${o.address.phone ?? ''} ${o.email}`.trim())]}]});
}
