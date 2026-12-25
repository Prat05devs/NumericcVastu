/** From payment to dispatch: the receipt email, the supplier's tracking sheet, and the email that carries the tracking ID. */
import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {Client, address, cartWith, checkout, configureShipping, payMock, prisma, product, staff} from '../support/helpers.js';
import {clearDevMailbox, devMailbox} from '../../src/lib/mail.js';
import {runJobs} from '../../src/services/jobs.js';

let desk: Awaited<ReturnType<typeof staff>>;
let variantId = '';
let phones = 9_000_000_000;

/** A paid order for a buyer with their own phone number, as the shop would leave it. */
async function paidOrder(fullName: string, phone = String(++phones)) {
  const {c, cartId} = await cartWith(variantId, 1);
  const {orderId, orderAccessToken} = (await checkout(c, cartId, {shippingAddress: {...address, fullName, phone}})).body.data;
  await payMock(c, orderId, orderAccessToken);
  const {publicCode, email} = await prisma.order.findUniqueOrThrow({where: {id: orderId}});
  return {id: orderId as string, code: publicCode, email, phone};
}
const row = (r: Partial<Record<'name' | 'phone' | 'trackingNo' | 'courier' | 'orderCode', string>>) => ({name: '', phone: '', trackingNo: '', courier: '', orderCode: '', ...r});
const mailsTo = (email: string, tag: string) => devMailbox().filter((m) => m.to === email && m.tag === tag);

/** The API starts sending in the background as well, so wait until nothing is queued or on its way. */
async function settle() {
  await runJobs();
  await vi.waitFor(async () => expect(await prisma.jobOutbox.count({where: {status: {in: ['PENDING', 'RUNNING']}, runAfter: {lte: new Date()}}})).toBe(0), {timeout: 10_000});
}

beforeAll(async () => {
  await configureShipping();
  await runJobs(); // anything earlier files left queued
  desk = await staff('FULFILLMENT');
  variantId = (await product({stock: 50, pricePaise: 129_900n})).variantId;
});
beforeEach(() => clearDevMailbox());

describe('receipt', () => {
  it('is emailed once on payment, with a link that opens only that order', async () => {
    const o = await paidOrder('Asha <b>Verma</b>'), other = await paidOrder('Someone Else');
    await settle(); await runJobs();
    const [mail, ...more] = mailsTo(o.email, 'order_paid');
    expect(more).toHaveLength(0);
    expect(mail!.subject).toContain(o.code);
    expect(mail!.text).toContain('Total paid: ₹1,398'); // item plus this test shop's ₹99 delivery
    expect(mail!.text).toContain('7 to 10 days');
    expect(mail!.html).not.toContain('<b>Verma'); // what a buyer types is never markup

    const token = new RegExp(`/orders/${o.id}\\?t=([\\w-]+)`).exec(mail!.text)![1]!;
    const guest = new Client();
    expect((await guest.get(`/orders/${o.id}`, {'X-Order-Token': token})).body.data).toMatchObject({publicCode: o.code, status: 'PAID'});
    expect((await guest.get(`/orders/${other.id}`, {'X-Order-Token': token})).status).toBe(404);
    expect((await guest.get(`/orders/${o.id}`, {'X-Order-Token': `${token}x`})).status).toBe(404);
  });
});

describe('the supplier’s tracking sheet', () => {
  it('matches rows by phone, holds back anything unsure, and changes nothing', async () => {
    const asha = await paidOrder('Asha Verma'), ravi = await paidOrder('Ravi Kumar');
    const twice = await paidOrder('Meena Joshi'), again = await paidOrder('Meena Joshi', twice.phone);
    const res = await desk.post('/admin/dispatch/check', {rows: [
      row({name: 'ASHA V.', phone: `+91 ${asha.phone.slice(0, 5)} ${asha.phone.slice(5)}`, trackingNo: 'T-1'}),
      row({name: 'Suresh', phone: ravi.phone, trackingNo: 'T-2'}),
      row({name: 'Nobody', phone: '9111111111', trackingNo: 'T-3'}),
      row({name: 'Ravi Kumar', phone: ravi.phone}),
      row({name: 'Meena Joshi', phone: twice.phone, trackingNo: 'T-5'}),
      row({name: 'Meena Joshi', phone: twice.phone, trackingNo: 'T-6', orderCode: again.code.toLowerCase()}),
      row({name: 'Asha Verma', phone: asha.phone, trackingNo: 'T-7', orderCode: 'SUPPLIER-55'}),
    ]});
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: {state: string}) => m.state)).toEqual(['READY', 'CHECK_NAME', 'NOT_FOUND', 'INCOMPLETE', 'SEVERAL', 'READY', 'REPEATED']);
    expect(res.body.data[0]).toMatchObject({orderId: asha.id, orderCode: asha.code, buyer: 'Asha Verma'});
    expect(res.body.data[5].orderId).toBe(again.id);
    expect(await prisma.order.count({where: {id: {in: [asha.id, ravi.id, twice.id, again.id]}, status: 'PAID'}})).toBe(4);
  });

  it('emails every buyer the courier, the tracking ID and its link, once', async () => {
    const one = await paidOrder('Kiran Rao'), two = await paidOrder('Vikram Singh');
    const parcels = [{orderId: one.id, courier: 'Delhivery', trackingNo: 'DLV-1001'}, {orderId: two.id, courier: 'Hill Couriers', trackingNo: 'HC/77'}];
    const sent = await desk.post('/admin/dispatch', {parcels});
    expect(sent.body.data.map((r: {ok: boolean}) => r.ok)).toEqual([true, true]);
    await settle();
    const known = mailsTo(one.email, 'order_shipped'), unknown = mailsTo(two.email, 'order_shipped');
    expect([known.length, unknown.length]).toEqual([1, 1]);
    expect(known[0]!.text).toContain('Courier: Delhivery');
    expect(known[0]!.text).toContain('Tracking ID: DLV-1001');
    expect(known[0]!.text).toContain('https://www.delhivery.com/track-v2/package/DLV-1001');
    expect(unknown[0]!.text).toContain('Tracking ID: HC/77'); // a courier we have no link for still gets its name and ID
    expect(unknown[0]!.text).toContain(`/orders/${two.id}?t=`);

    clearDevMailbox();
    const retry = await desk.post('/admin/dispatch', {parcels: [parcels[0]]});
    expect(retry.body.data[0].ok).toBe(false);
    await settle();
    expect(mailsTo(one.email, 'order_shipped')).toHaveLength(0);
    const check = await desk.post('/admin/dispatch/check', {rows: [row({name: 'Kiran Rao', phone: one.phone, trackingNo: 'DLV-1001'})]});
    expect(check.body.data[0]).toMatchObject({state: 'SENT', orderId: one.id});
  });

  it('sends the rest when one parcel cannot be sent', async () => {
    const good = await paidOrder('Leela Nair');
    const res = await desk.post('/admin/dispatch', {parcels: [{orderId: '01JABCDEFGHJKMNPQRSTVWXYZ0', courier: 'Ekart', trackingNo: 'EK-1'}, {orderId: good.id, courier: 'Ekart', trackingNo: 'EK-2'}]});
    expect(res.body.data.map((r: {ok: boolean}) => r.ok)).toEqual([false, true]);
    expect((await prisma.order.findUniqueOrThrow({where: {id: good.id}})).status).toBe('SHIPPED');
  });

  it('gives the order desk a sheet of paid orders for the supplier, and nobody else', async () => {
    const o = await paidOrder('=HYPERLINK("x")');
    const sheet = await desk.get('/admin/dispatch/orders.csv');
    expect(sheet.text.split('\n')[0]).toContain('Order number,Buyer name,Phone');
    const line = sheet.text.split('\n').find((l) => l.includes(o.code))!;
    expect(line).toContain(o.phone);
    expect(line).not.toContain(',=HYPERLINK'); // a name can never run as a formula in the supplier's Excel
    for (const role of ['SUPPORT', 'MARKETING'] as const) {
      const other = await staff(role);
      expect((await other.get('/admin/dispatch/orders.csv')).status).toBe(403);
      expect((await other.post('/admin/dispatch', {parcels: [{orderId: o.id, courier: 'Ekart', trackingNo: 'EK-9'}]})).status).toBe(403);
    }
    expect((await new Client().get('/admin/dispatch')).status).toBe(401);
  });
});
