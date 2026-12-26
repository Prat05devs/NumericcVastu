/** The way to a paid order: a full address, one reminder to pay, and a made-to-order watch from request to delivery address. */
import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {Client, address, cartWith, checkout, configureShipping, key, payMock, prisma, product, staff} from '../support/helpers.js';
import {clearDevMailbox, devMailbox} from '../../src/lib/mail.js';
import {ulid} from '../../src/lib/ids.js';
import {runJobs} from '../../src/services/jobs.js';

let variantId = '';
const mailsTo = (email: string, tag: string) => devMailbox().filter((m) => m.to === email && m.tag === tag);
async function settle() {
  await runJobs();
  await vi.waitFor(async () => expect(await prisma.jobOutbox.count({where: {status: {in: ['PENDING', 'RUNNING']}, runAfter: {lte: new Date()}}})).toBe(0), {timeout: 10_000});
}
/** Twenty minutes pass for this order's reminder. */
async function reminderIsDue(orderId: string) {
  const moved = await prisma.jobOutbox.updateMany({where: {dedupeKey: `order_unpaid:${orderId}`}, data: {runAfter: new Date(Date.now() - 1000)}});
  expect(moved.count).toBe(1);
  await settle();
}
async function order(more: Record<string, unknown> = {}) {
  const {c, cartId} = await cartWith(variantId, 1);
  const {orderId, orderAccessToken} = (await checkout(c, cartId, more)).body.data as {orderId: string; orderAccessToken: string};
  return {c, orderId, token: orderAccessToken, email: (await prisma.order.findUniqueOrThrow({where: {id: orderId}})).email};
}

beforeAll(async () => { await configureShipping(); await runJobs(); variantId = (await product({stock: 50, pricePaise: 129_900n})).variantId; });
beforeEach(() => clearDevMailbox());

describe('an order that is not paid yet', () => {
  it('gets one email with a link to pay, while it can still be paid', async () => {
    const o = await order();
    await settle();
    expect(mailsTo(o.email, 'order_unpaid')).toHaveLength(0); // not straight away
    await reminderIsDue(o.orderId);
    const [mail, ...more] = mailsTo(o.email, 'order_unpaid');
    expect(more).toHaveLength(0);
    const token = new RegExp(`/orders/${o.orderId}\\?t=([\\w-]+)`).exec(mail!.text)![1]!;
    expect((await new Client().get(`/orders/${o.orderId}`, {'X-Order-Token': token})).body.data).toMatchObject({status: 'AWAITING_PAYMENT', madeToOrder: false});
  });
  it('is not written to once it is paid or has lapsed', async () => {
    const paid = await order(), late = await order();
    await payMock(paid.c, paid.orderId, paid.token);
    await prisma.order.update({where: {id: late.orderId}, data: {paymentDueAt: new Date(Date.now() - 1000)}});
    await reminderIsDue(paid.orderId); await reminderIsDue(late.orderId);
    expect(mailsTo(paid.email, 'order_unpaid')).toHaveLength(0);
    expect(mailsTo(late.email, 'order_unpaid')).toHaveLength(0);
  });
});

describe('where an order goes', () => {
  it('keeps the street and landmark for the buyer and for the team that sends it', async () => {
    const o = await order({shippingAddress: {...address, line1: 'Flat 12', line2: 'Church Street', locality: 'Near Hanuman Mandir'}});
    await payMock(o.c, o.orderId, o.token);
    await settle();
    for (const mail of [mailsTo(o.email, 'order_paid')[0]!, mailsTo('team@example.test', 'order_team')[0]!]) for (const part of ['Flat 12', 'Church Street', 'Landmark: Near Hanuman Mandir', '248001']) expect(mail.text).toContain(part);
  });
  it('lets the customer type the city when the PIN directory cannot be reached', async () => {
    expect((await new Client().get('/delivery/pin/248001')).body.data).toEqual({known: null, city: '', state: '', areas: []});
    expect((await new Client().get('/delivery/pin/12')).status).toBe(422);
  });
});

describe('a watch made to order', () => {
  it('opens from the email, takes the delivery address with the yes, and says how long it takes in its own words', async () => {
    const guest = await new Client().init();
    const email = `watch-${ulid().toLowerCase()}@example.test`;
    const {referenceCode, accessToken} = (await guest.post('/custom-requests', {requestType: 'WRISTWATCH', name: 'Ravi Kumar', email, phone: '9876501234', preferredStyle: 'Green dial', budgetBand: 'UNSURE', requirements: 'For my office', dateOfBirth: '1990-05-14', consentVersion: 'v1', consent: true})).body.data;
    await settle();
    const link = (tag: string) => new RegExp(`status\\?ref=${referenceCode}&t=([\\w-]+)`).exec(mailsTo(email, tag)[0]!.text)![1]!;
    const fromMail = {'X-Request-Token': link('request')};
    expect(fromMail['X-Request-Token']).not.toBe(accessToken);
    expect((await guest.get(`/custom-requests/${referenceCode}`, fromMail)).body.data.status).toBe('REQUESTED');
    expect((await guest.get(`/custom-requests/${referenceCode}`, {'X-Request-Token': `${link('request')}x`})).status).toBe(404);
    const alert = mailsTo('team@example.test', 'enquiry_team')[0]!;
    expect(alert.subject).toContain(referenceCode);
    for (const secret of ['Ravi', email, '1990']) expect(alert.text + JSON.stringify(await prisma.jobOutbox.findMany({where: {type: 'email.enquiry_team'}}))).not.toContain(secret);

    const desk = await staff('OWNER');
    const {id} = await prisma.customRequest.findUniqueOrThrow({where: {referenceCode}});
    await desk.patch(`/admin/custom-requests/${id}/status`, {status: 'REVIEWING'});
    await desk.post(`/admin/custom-requests/${id}/quotes`, {items: [{description: 'Green dial watch', qty: 1, unitPaise: '1450000', taxPaise: '0'}], validDays: 7, terms: 'Made in 21 working days.'});
    await settle();
    expect(mailsTo(email, 'quote')[0]!.text).toMatch(/₹14,500[\s\S]*21 working days/);

    const accept = (body: object) => guest.post(`/custom-requests/${referenceCode}/accept-quote`, {version: 1, acceptTerms: true, ...body}, {'X-Request-Token': link('quote'), 'Idempotency-Key': key()});
    expect((await accept({})).status).toBe(422); // nowhere to send it
    const {orderId, orderAccessToken} = (await accept({shippingAddress: {...address, line2: 'Church Street'}})).body.data;
    const quote = (await guest.get(`/custom-requests/${referenceCode}`, fromMail)).body.data.quotes[0];
    expect((await new Client().get(`/orders/${orderId}`, {'X-Order-Token': quote.orderToken})).body.data).toMatchObject({madeToOrder: true, shippingAddress: {line2: 'Church Street', postalCode: '248001'}});
    await payMock(guest, orderId, orderAccessToken);
    await settle();
    const receipt = mailsTo(email, 'order_paid')[0]!.text;
    expect(receipt).toContain('Church Street');
    expect(receipt).not.toContain('7 to 10 days');
    expect((await guest.get(`/orders/${orderId}/tracking`, {'X-Order-Token': orderAccessToken})).body.data.arrives).toBeNull();
  });
});
