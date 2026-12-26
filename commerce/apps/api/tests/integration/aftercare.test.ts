/** After the sale: what comes back in stock, what the buyer is told while an order is checked, and what the team hears about. */
import {beforeAll, describe, expect, it} from 'vitest';
import {ulid} from '../../src/lib/ids.js';
import {devMailbox} from '../../src/lib/mail.js';
import {enqueue} from '../../src/lib/outbox.js';
import {mockCharge} from '../../src/providers/payments/index.js';
import {expireHolds, reconcile, runOutbox} from '../../src/services/jobs.js';
import {handlePaymentWebhook} from '../../src/services/payments.js';
import {cartWith, checkout, configureShipping, inventory, key, payMock, prisma, product, staff, type Client} from '../support/helpers.js';

const TEAM = 'team@example.test';
const mails = (to: string, tag: string, about = '') => devMailbox().filter((m) => m.to === to && m.tag === tag && m.subject.includes(about));
beforeAll(configureShipping);

/** A paid order for two different pieces, 1 and 2 of them. */
async function paidPair() {
  const [a, b] = [await product({stock: 5}), await product({stock: 5})];
  const {c, cartId} = await cartWith(a.variantId, 1);
  await c.put(`/carts/${cartId}/items/${b.variantId}`, {qty: 2});
  const o = (await checkout(c, cartId)).body.data as {orderId: string; orderAccessToken: string; publicCode: string; totalPaise: string};
  await payMock(c, o.orderId, o.orderAccessToken);
  const lines = await prisma.orderLine.findMany({where: {orderId: o.orderId}});
  const line = (variantId: string) => lines.find((l) => l.variantId === variantId)!.id;
  return {c, o, a, b, lineA: line(a.variantId), lineB: line(b.variantId)};
}
const stock = async (...variantIds: string[]) => Promise.all(variantIds.map(async (id) => (await inventory(id)).onHandQty));

/** An order whose payment arrives after its stock hold lapsed and the last piece was sold to someone else. */
async function paidTooLate() {
  const p = await product({stock: 1});
  const buy = async (c: Client, cartId: string) => (await checkout(c, cartId)).body.data;
  const first = await cartWith(p.variantId), o = await buy(first.c, first.cartId);
  const intent = await first.c.post(`/orders/${o.orderId}/payment-intents`, {}, {'Idempotency-Key': key(), 'X-Order-Token': o.orderAccessToken});
  await prisma.inventoryReservation.updateMany({where: {orderId: o.orderId}, data: {expiresAt: new Date(Date.now() - 60_000)}});
  await expireHolds();
  const second = await cartWith(p.variantId), winner = await buy(second.c, second.cartId);
  await payMock(second.c, winner.orderId, winner.orderAccessToken);
  const charge = await mockCharge(intent.body.data.checkout.orderId, 'success');
  await handlePaymentWebhook('mock', charge.body, {'x-razorpay-signature': charge.signature, 'x-razorpay-event-id': charge.eventId});
  const {email} = await prisma.order.findUniqueOrThrow({where: {id: o.orderId}});
  return {p, o, email};
}

describe('stock that comes back', () => {
  it('a refund before shipping puts back only the items staff chose, once', async () => {
    const {o, a, b, lineA, lineB} = await paidPair();
    expect(await stock(a.variantId, b.variantId)).toEqual([4, 3]);
    const finance = await staff('FINANCE');
    const refund = (amountPaise: string, restockLineIds?: string[]) => finance.post(`/admin/orders/${o.orderId}/refund`, {amountPaise, reason: 'Buyer changed their mind', restockLineIds}, {'Idempotency-Key': key()});
    expect((await finance.get(`/admin/orders/${o.orderId}`)).body.data.actions).toMatchObject({refund: true, restock: true});
    expect((await refund('1000')).status).toBe(202);
    expect(await stock(a.variantId, b.variantId)).toEqual([4, 3]);
    expect((await refund('1000', [ulid()])).status).toBe(422); // not a line of this order, and nothing is refunded
    expect((await refund('100000', [lineA])).status).toBe(202);
    expect(await stock(a.variantId, b.variantId)).toEqual([5, 3]);
    expect((await refund(String(BigInt(o.totalPaise) - 101_000n), [lineA, lineB])).status).toBe(202);
    expect(await stock(a.variantId, b.variantId)).toEqual([5, 5]);
    expect((await prisma.order.findUniqueOrThrow({where: {id: o.orderId}})).status).toBe('REFUNDED');
  });

  it('a received return puts back only what the buyer sent, and a shipped order is never restocked by a refund', async () => {
    const {o, a, b, lineA, lineB} = await paidPair();
    await prisma.order.update({where: {id: o.orderId}, data: {status: 'RETURN_REQUESTED'}});
    const returnId = ulid();
    await prisma.returnRequest.create({data: {id: returnId, orderId: o.orderId, status: 'APPROVED', reason: 'One piece did not suit', lineIdsJson: [lineB]}});
    const finance = await staff('FINANCE');
    expect((await finance.post(`/admin/orders/${o.orderId}/refund`, {amountPaise: '100', reason: 'Too early', restockLineIds: [lineA]}, {'Idempotency-Key': key()})).status).toBe(409);
    expect((await (await staff('SUPPORT')).patch(`/admin/returns/${returnId}`, {status: 'RECEIVED', restock: true, note: 'Received unused'})).status).toBe(200);
    expect(await stock(a.variantId, b.variantId)).toEqual([4, 5]);
  });
});

describe('an order paid too late', () => {
  it('is not promised to the buyer until staff approve it', async () => {
    const {p, o, email} = await paidTooLate();
    await runOutbox();
    const [first] = mails(email, 'order_paid');
    expect(first!.subject).toBe(`Order ${o.publicCode}: payment received, we are checking your order`);
    expect(first!.text).toContain('you get all your money back');
    expect(first!.text).not.toMatch(/arrives in|dispatched/);
    expect(mails(TEAM, 'order_team', o.publicCode)[0]!.subject).toMatch(/^Check stock first/);

    await prisma.inventoryItem.update({where: {variantId: p.variantId}, data: {onHandQty: 1}});
    expect((await (await staff('OWNER')).post(`/admin/orders/${o.orderId}/approve-review`, {note: 'New stock received'})).status).toBe(200);
    await expect.poll(() => mails(email, 'order_paid').length).toBe(2);
    expect(mails(email, 'order_paid')[1]).toMatchObject({subject: `Order ${o.publicCode} confirmed: your receipt`, text: expect.stringContaining('your order arrives in')});
  });
});

describe('what the team hears about', () => {
  it('a buyer asking to cancel a paid order reaches the team by email at once', async () => {
    const {c, o} = await paidPair();
    const asked = await c.post(`/orders/${o.orderId}/cancel`, {reason: 'Ordered the <wrong> size'}, {'X-Order-Token': o.orderAccessToken});
    expect(asked.body.data.cancellationRequested).toBe(true);
    await expect.poll(() => mails(TEAM, 'order_alert', o.publicCode).length).toBe(1);
    const [mail] = mails(TEAM, 'order_alert', o.publicCode);
    expect(mail!.subject).toContain('Buyer asks to cancel');
    expect(mail!.text).toContain('Ordered the <wrong> size');
    expect(mail!.html).toContain('&lt;wrong&gt;');
    expect(mail!.text).toContain(`/admin/orders/${o.orderId}`);
  });

  it('a second payment names the payment to give back', async () => {
    const {o} = await paidPair();
    await prisma.$transaction((tx) => enqueue(tx, 'finance.alert', {orderId: o.orderId, kind: 'DUPLICATE_CAPTURE', providerPaymentId: 'pay_second', amountMinor: 299900n, currency: 'INR'}, `dup_capture:${ulid()}`));
    await runOutbox();
    expect(mails(TEAM, 'order_alert', o.publicCode)[0]).toMatchObject({subject: expect.stringContaining('Buyer paid twice'), text: expect.stringMatching(/pay_second[\s\S]*2999\.00 INR/)});
  });
});

describe('payments whose answer got lost', () => {
  it('a fresh payment is found although many abandoned checkouts are waiting', async () => {
    const {c, cartId} = await cartWith((await product({stock: 100})).variantId);
    const paid = (await checkout(c, cartId)).body.data;
    await payMock(c, paid.orderId, paid.orderAccessToken, 'success', false);
    const {id: orderId, ...order} = await prisma.order.findUniqueOrThrow({where: {id: paid.orderId}});
    const abandoned = Array.from({length: 55}, () => ({order: ulid(), payment: ulid()}));
    const old = new Date(Date.now() - 86_400_000);
    await prisma.order.createMany({data: abandoned.map((x, i) => ({...order, id: x.order, publicCode: `OLD${Date.now().toString(36)}${i}`}) as never)});
    await prisma.payment.createMany({data: abandoned.map((x) => ({id: x.payment, orderId: x.order, provider: 'mock', environment: 'test', providerOrderId: `gone_${x.payment}`, amountPaise: 100n, providerAmountMinor: 100n, status: 'CREATED', createdAt: old})) as never});
    try {
      await prisma.payment.updateMany({where: {orderId}, data: {createdAt: new Date(Date.now() - 6 * 60_000)}});
      await reconcile();
      expect((await prisma.order.findUniqueOrThrow({where: {id: orderId}})).status).toBe('PAID');
    } finally {
      await prisma.payment.deleteMany({where: {id: {in: abandoned.map((x) => x.payment)}}});
      await prisma.order.deleteMany({where: {id: {in: abandoned.map((x) => x.order)}}});
    }
  });
});
