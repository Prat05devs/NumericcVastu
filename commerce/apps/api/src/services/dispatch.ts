import type {IndianAddress, SheetMatch, SheetRowState, TrackingSheet} from '@sc/contracts';
import {csv} from '../lib/csv.js';
import {prisma} from '../lib/db.js';
import {AppError} from '../lib/errors.js';
import {logger} from '../lib/logger.js';
import {shipOrder} from './shipping.js';

/**
 * Sends the supplier's tracking IDs to buyers in bulk. A sheet row is matched to a paid, unsent order by the buyer's
 * phone number (or the order number, when the sheet has it), and the name must agree before anything is sent, because a
 * wrong match would show one buyer another buyer's parcel. Matching changes nothing; staff review it, then dispatch.
 */
const OPEN = ['PAID', 'PROCESSING'];

const lastTen = (phone: string) => phone.replace(/\D/g, '').slice(-10);
const words = (name: string) => name.toLowerCase().normalize('NFKD').split(/[^\p{L}\p{M}]+/u).filter((w) => w.length > 1 && !['mr', 'mrs', 'ms', 'dr', 'shri', 'smt'].includes(w));
/** Suppliers shorten names, so one shared word is enough; a sheet without a name relies on the phone number. */
const sameName = (a: string, b: string) => !words(a).length || words(a).some((w) => words(b).includes(w));

const openOrders = () => prisma.order.findMany({where: {status: {in: OPEN}, customRequestId: null}, orderBy: {createdAt: 'asc'}, take: 5000, select: {id: true, publicCode: true, createdAt: true, addresses: {where: {type: 'SHIPPING'}, select: {snapshotJson: true}}, lines: {select: {titleSnapshot: true, skuSnapshot: true, qty: true}}}});
const buyerOf = (o: {addresses: {snapshotJson: unknown}[]}) => (o.addresses[0]?.snapshotJson ?? {}) as Partial<IndianAddress>;

export async function matchSheet({rows}: TrackingSheet): Promise<SheetMatch[]> {
  const orders = (await openOrders()).map((o) => ({id: o.id, code: o.publicCode, name: buyerOf(o).fullName ?? '', phone: lastTen(buyerOf(o).phone ?? '')}));
  const sent = await prisma.shipment.findMany({where: {trackingNo: {in: rows.map((r) => r.trackingNo).filter(Boolean)}}, select: {trackingNo: true, order: {select: {id: true, publicCode: true}}}});
  const usedOrder = new Set<string>(), usedTracking = new Set<string>();
  return rows.map((r, row) => {
    const found = (state: SheetRowState, o?: {id: string; code: string; name?: string}): SheetMatch => ({row, state, orderId: o?.id ?? null, orderCode: o?.code ?? null, buyer: o?.name ?? null});
    const phone = lastTen(r.phone), code = /^NVC-/i.test(r.orderCode) ? r.orderCode.toUpperCase() : ''; // the supplier's own order numbers are not ours
    if (!r.trackingNo || (phone.length < 10 && !code)) return found('INCOMPLETE');
    const before = sent.find((s) => s.trackingNo === r.trackingNo);
    if (before) return found('SENT', {id: before.order.id, code: before.order.publicCode});
    const matches = orders.filter((o) => (code ? o.code === code : o.phone === phone));
    if (matches.length !== 1) return found(matches.length ? 'SEVERAL' : 'NOT_FOUND');
    const o = matches[0]!;
    if (usedOrder.has(o.id) || usedTracking.has(r.trackingNo)) return found('REPEATED', o);
    usedOrder.add(o.id); usedTracking.add(r.trackingNo);
    return found(sameName(r.name, o.name) ? 'READY' : 'CHECK_NAME', o);
  });
}

/** Marks each order shipped, which queues its email. One that fails never stops the rest. */
export async function dispatchParcels(parcels: {orderId: string; courier: string; trackingNo: string}[], actorId: string) {
  const results: {orderId: string; ok: boolean; message: string}[] = [];
  for (const p of parcels) {
    try {
      await shipOrder(p.orderId, {provider: 'manual', courier: p.courier, trackingNo: p.trackingNo}, actorId);
      results.push({orderId: p.orderId, ok: true, message: ''});
    } catch (err) {
      if (!(err instanceof AppError)) logger.error({err, orderId: p.orderId}, 'dispatch failed');
      results.push({orderId: p.orderId, ok: false, message: err instanceof AppError ? err.message : 'Could not be sent. Please try this one again.'});
    }
  }
  return results;
}

/** What the supplier needs to pack and send. They fill in the last two columns, and the same file is uploaded back. */
export async function ordersToSend(): Promise<string> {
  const rows = (await openOrders()).map((o) => {
    const b = buyerOf(o);
    return [o.publicCode, b.fullName, b.phone, [b.line1, b.line2, b.locality && `Landmark: ${b.locality}`].filter(Boolean).join(', '), b.city, b.state, b.postalCode, o.lines.map((l) => `${l.titleSnapshot} × ${l.qty}`).join('; '), '', ''];
  });
  return csv([['Order number', 'Buyer name', 'Phone', 'Address', 'City', 'State', 'PIN code', 'Items', 'Courier', 'Tracking ID'], ...rows]);
}
