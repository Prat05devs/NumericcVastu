import type {SalesFigures, SalesReport} from '@sc/contracts';
import {prisma} from '../lib/db.js';

/**
 * Sales report over both places money comes in: website bookings and crystal shop orders. A sale counts on the day it
 * was paid (India time), also when it was refunded later; test payments are left out.
 */
type Group = {day: string; currency: string; kind: string; name: string; sales: bigint; discount: bigint | string | null; received: bigint | string | null; refunded: bigint | string | null};
type Sums = {sales: number; discount: bigint; received: bigint; refunded: bigint};

const big = (v: bigint | string | null) => BigInt(v ?? 0);

/** Adds up the groups that share a key, keeping the key's own fields. */
function sumBy<K extends object>(groups: Group[], keyOf: (g: Group) => K): (K & SalesFigures & {received: bigint})[] {
  const found = new Map<string, {key: K; sums: Sums}>();
  for (const g of groups) {
    const key = keyOf(g), id = JSON.stringify(key);
    const {sums} = found.get(id) ?? found.set(id, {key, sums: {sales: 0, discount: 0n, received: 0n, refunded: 0n}}).get(id)!;
    sums.sales += Number(g.sales); sums.discount += big(g.discount); sums.received += big(g.received); sums.refunded += big(g.refunded);
  }
  return [...found.values()].map(({key, sums}) => ({...key, sales: sums.sales, discountMinor: String(sums.discount), receivedMinor: String(sums.received), refundedMinor: String(sums.refunded), received: sums.received}));
}
const plain = <T extends {received: bigint}>({received: _received, ...row}: T) => row;

export async function salesReport(from: Date, to: Date): Promise<Omit<SalesReport, 'from' | 'to'>> {
  const [website, shop] = await Promise.all([
    prisma.$queryRaw<Group[]>`
      SELECT DATE_FORMAT(CONVERT_TZ(paid_at, '+00:00', '+05:30'), '%Y-%m-%d') AS day, currency, kind, MAX(offer_name) AS name, COUNT(*) AS sales,
        SUM(discount_minor) AS discount, SUM(amount_minor) AS received, SUM(IF(payment_status = 'REFUNDED', amount_minor, 0)) AS refunded
      FROM service_bookings WHERE paid_at BETWEEN ${from} AND ${to} AND payment_status IN ('PAID', 'REFUNDED') AND environment = 'live'
      GROUP BY day, currency, kind, offer_id`,
    prisma.$queryRaw<Group[]>`
      SELECT DATE_FORMAT(CONVERT_TZ(o.paid_at, '+00:00', '+05:30'), '%Y-%m-%d') AS day, o.currency, 'shop' AS kind, 'Crystal shop orders' AS name, COUNT(*) AS sales,
        SUM(o.discount_paise) AS discount, SUM(o.total_paise) AS received, SUM(o.refunded_paise) AS refunded
      FROM orders o WHERE o.paid_at BETWEEN ${from} AND ${to} AND EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.environment = 'live')
      GROUP BY day, o.currency`,
  ]);
  const groups = [...website, ...shop];
  const rupeesFirst = (a: {currency: string}, b: {currency: string}) => Number(b.currency === 'INR') - Number(a.currency === 'INR') || a.currency.localeCompare(b.currency);
  return {
    totals: sumBy(groups, (g) => ({currency: g.currency})).sort(rupeesFirst).map(plain),
    items: sumBy(groups, (g) => ({currency: g.currency, kind: g.kind, name: g.name})).sort((a, b) => rupeesFirst(a, b) || (b.received > a.received ? 1 : b.received < a.received ? -1 : 0)).map(plain),
    days: sumBy(groups, (g) => ({day: g.day, currency: g.currency})).sort((a, b) => a.day.localeCompare(b.day) || rupeesFirst(a, b)).map(plain),
  };
}

const KIND: Record<string, string> = {course: 'Course', consultation: 'Consultation', report: 'Report'};
const amount = (minor: bigint) => (Number(minor) / 100).toFixed(2);
const istTime = (d: Date | null) => (d ? new Date(d.getTime() + 5.5 * 3_600_000).toISOString().slice(0, 16).split('T') : ['', '']);

/** The same sales one by one, for the spreadsheet download. No names or contact details: those need the Bookings export. */
export async function salesRows(from: Date, to: Date): Promise<unknown[][]> {
  const paidAt = {gte: from, lte: to};
  const [bookings, orders] = await Promise.all([
    prisma.serviceBooking.findMany({where: {paidAt, paymentStatus: {in: ['PAID', 'REFUNDED']}, environment: 'live'}, omit: {contactRef: true}}),
    prisma.order.findMany({where: {paidAt, payments: {some: {environment: 'live'}}}, select: {paidAt: true, publicCode: true, currency: true, totalPaise: true, discountPaise: true, refundedPaise: true}}),
  ]);
  const sales = [
    ...bookings.map((b) => ({paidAt: b.paidAt, type: KIND[b.kind] ?? b.kind, name: b.offerName, discount: b.discountMinor, received: b.amountMinor, refunded: b.paymentStatus === 'REFUNDED' ? b.amountMinor : 0n, currency: b.currency, coupon: b.couponCode ?? '', reference: b.providerPaymentId ?? b.providerOrderId})),
    ...orders.map((o) => ({paidAt: o.paidAt, type: 'Crystal shop', name: 'Shop order', discount: o.discountPaise, received: o.totalPaise, refunded: o.refundedPaise, currency: o.currency, coupon: '', reference: o.publicCode})),
  ].sort((a, b) => Number(a.paidAt) - Number(b.paidAt));
  const totals = [...new Set(sales.map((s) => s.currency))].map((currency) => {
    const add = (k: 'discount' | 'received' | 'refunded') => sales.filter((s) => s.currency === currency).reduce((t, s) => t + s[k], 0n);
    return ['Total', '', '', '', amount(add('discount')), amount(add('received')), amount(add('refunded')), amount(add('received') - add('refunded')), currency, '', ''];
  });
  return [
    ['Paid on', 'Time (India)', 'Type', 'Item', 'Discount', 'Received', 'Refunded', 'Kept', 'Currency', 'Coupon', 'Payment or order number'],
    ...sales.map((s) => [...istTime(s.paidAt), s.type, s.name, amount(s.discount), amount(s.received), amount(s.refunded), amount(s.received - s.refunded), s.currency, s.coupon, s.reference]),
    ...totals,
  ];
}
