/** Sales report: website bookings and shop orders together, by India-time day, without test payments or unpaid checkouts. */
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import {encrypt} from '../../src/lib/crypto.js';
import {ulid} from '../../src/lib/ids.js';
import {istTime} from '../../src/lib/india-time.js';
import {cartWith, checkout, configureShipping, Client, payMock, prisma, product, staff} from '../support/helpers.js';

// A month no other test uses.
const RANGE = 'from=2031-03-01&to=2031-03-31';
const sale = (data: {offerId: string; offerName: string; kind: string; amountMinor: bigint; paidAt: string} & Record<string, unknown>) =>
  prisma.serviceBooking.create({data: {id: ulid(), providerOrderId: `order_${ulid()}`, paymentStatus: 'PAID', contactRef: encrypt('{"customer":{"name":"Riya Private"},"details":{}}'), ...data, paidAt: new Date(data.paidAt)}});

/** Other tests list every booking, and each test file encrypts with its own key: leave none behind. */
async function cleanUp() {
  const paidAt = {gte: new Date('2031-01-01'), lt: new Date('2032-01-01')};
  await prisma.serviceBooking.deleteMany({where: {paidAt}});
  await prisma.order.updateMany({where: {paidAt}, data: {paidAt: new Date('2020-01-01')}});
}

describe('sales report', () => {
  afterAll(cleanUp);
  beforeAll(async () => {
    await configureShipping();
    await cleanUp();
    const consult = {offerId: 'consult-career', offerName: 'Career Session', kind: 'consultation'};
    await sale({...consult, amountMinor: 700_000n, refundedMinor: 20_000n, discountMinor: 300_000n, couponCode: 'NEWYEAR', paidAt: '2031-03-09T19:00:00Z'}); // 10 March, 00:30 in India
    await sale({...consult, amountMinor: 1_000_000n, paymentStatus: 'REFUNDED', refundedMinor: 1_000_000n, paidAt: '2031-03-10T06:00:00Z'});
    await sale({offerId: 'report', offerName: '=Report "2027", full', kind: 'report', currency: 'USD', amountMinor: 1_000n, paidAt: '2031-03-12T06:00:00Z'});
    await sale({...consult, amountMinor: 9_999_999n, environment: 'test', paidAt: '2031-03-10T06:00:00Z'});
    await sale({...consult, amountMinor: 9_999_999n, paymentStatus: 'FAILED', paidAt: '2031-03-10T06:00:00Z'});
    await sale({...consult, amountMinor: 9_999_999n, paidAt: '2031-03-31T18:30:00Z'}); // already 1 April in India
    // One real shop order and one paid with test keys.
    for (const environment of ['live', 'test']) {
      const p = await product({stock: 1, pricePaise: 250_000n});
      const {c, cartId} = await cartWith(p.variantId);
      const placed = await checkout(c, cartId);
      const {orderId, orderAccessToken} = placed.body.data;
      await payMock(c, orderId, orderAccessToken);
      await prisma.order.update({where: {id: orderId}, data: {paidAt: new Date('2031-03-12T06:00:00Z'), totalPaise: 250_000n, discountPaise: 0n, refundedPaise: 50_000n}});
      await prisma.payment.updateMany({where: {orderId}, data: {environment}});
    }
  });

  it('adds up what was sold, by item and by day, and never mixes currencies', async () => {
    const finance = await staff('FINANCE');
    const {data} = (await finance.get(`/admin/reports/sales?${RANGE}`)).body;
    expect(data.totals).toEqual([
      {currency: 'INR', sales: 3, discountMinor: '300000', receivedMinor: '1950000', refundedMinor: '1070000'},
      {currency: 'USD', sales: 1, discountMinor: '0', receivedMinor: '1000', refundedMinor: '0'},
    ]);
    expect(data.items.map((i: {name: string; kind: string; sales: number}) => [i.kind, i.name, i.sales])).toEqual([['consultation', 'Career Session', 2], ['shop', 'Crystal shop orders', 1], ['report', '=Report "2027", full', 1]]);
    expect(data.days.map((d: {day: string; currency: string; receivedMinor: string}) => [d.day, d.currency, d.receivedMinor])).toEqual([['2031-03-10', 'INR', '1700000'], ['2031-03-12', 'INR', '250000'], ['2031-03-12', 'USD', '1000']]);
  });

  it('downloads one row per sale, safe to open in Excel and without customer details', async () => {
    const finance = await staff('FINANCE');
    const file = await finance.get(`/admin/reports/sales?${RANGE}&format=csv`);
    expect(file.headers['content-type']).toMatch(/text\/csv/);
    expect(file.headers['content-disposition']).toContain('sales-2031-03-01-to-2031-03-31.csv');
    const lines = file.text.replace('\uFEFF', '').split('\r\n');
    expect(lines).toHaveLength(1 + 4 + 2);
    expect(lines[1]).toMatch(/^2031-03-10,00:30,Consultation,Career Session,3000\.00,7000\.00,200\.00,6800\.00,INR,NEWYEAR,order_/);
    expect(file.text).toContain(`"'=Report ""2027"", full"`);
    expect(lines.at(-2)).toBe('Total,,,,3000.00,19500.00,10700.00,8800.00,INR,,');
    expect(file.text).not.toContain('Riya');
  });

  it('the overview counts a sale on its day in India, and only rupees as rupees', async () => {
    const owner = await staff('OWNER');
    const website = async () => (await owner.get('/admin/overview')).body.data.website as {reportsGross30: string; daily: {day: string; count: number}[]};
    const before = await website();
    const [today] = istTime(new Date());
    expect(before.daily).toHaveLength(14);
    expect(before.daily.at(-1)!.day).toBe(today);
    // Half past midnight in India is still the day before in UTC, where the server's clock runs.
    const ids = [
      await sale({offerId: 'report', offerName: 'Report', kind: 'report', amountMinor: 69_900n, paidAt: `${today}T00:30:00+05:30`}),
      await sale({offerId: 'report', offerName: 'Report', kind: 'report', currency: 'USD', amountMinor: 1_000n, paidAt: `${today}T00:30:00+05:30`}),
    ].map((b) => b.id);
    const after = await website();
    await prisma.serviceBooking.deleteMany({where: {id: {in: ids}}});
    expect(after.daily.at(-1)!.count).toBe(before.daily.at(-1)!.count + 1);
    expect(Number(after.reportsGross30) - Number(before.reportsGross30)).toBe(69_900);
  });

  it('is empty but valid without sales, and refuses wrong dates and other roles', async () => {
    const finance = await staff('FINANCE');
    expect((await finance.get('/admin/reports/sales?from=2032-01-01&to=2032-01-31')).body.data).toEqual({from: '2032-01-01', to: '2032-01-31', totals: [], items: [], days: []});
    for (const bad of ['from=2031-03-31&to=2031-03-01', 'from=2031-01-01&to=2033-01-01', 'from=&to=2031-03-01', 'from=2031-13-45&to=2031-03-01']) expect((await finance.get(`/admin/reports/sales?${bad}`)).status).toBe(422);
    expect((await (await staff('SUPPORT')).get(`/admin/reports/sales?${RANGE}`)).status).toBe(403);
    expect((await (await new Client().init()).get(`/admin/reports/sales?${RANGE}`)).status).toBe(401);
  });
});
