/** The numerology report offered beside the pieces at checkout. */
import {afterEach, beforeAll, describe, expect, it, vi} from 'vitest';
import {ulid} from '../../src/lib/ids.js';
import {Client, cartWith, checkout, configureShipping, key, payMock, prisma, product, staff, website} from '../support/helpers.js';
import {devMailbox} from '../../src/lib/mail.js';
import {runJobs} from '../../src/services/jobs.js';

const LINK = 'https://www.numericcvaastu.com/my-report/open?pass=shop-pass_1&lang=en';
const report = {report: 'complete', name: 'Meera Gupta', dob: '1992-03-08', phone: '9876501234', gender: 'female'};
const ready = () => website(() => Response.json({link: LINK}));
const orderOf = async (c: Client, id: string, token: string) => (await c.get(`/orders/${id}`, {'X-Order-Token': token})).body.data;

beforeAll(configureShipping);
afterEach(() => vi.restoreAllMocks());

/** An order for one ₹1,000 piece with the report added. */
async function ordered() {
  const {variantId} = await product({stock: 5});
  const {c, cartId} = await cartWith(variantId);
  const site = ready();
  const res = await checkout(c, cartId, {reports: [report]});
  expect(res.status).toBe(201);
  return {c, site, body: res.body.data, orderId: res.body.data.orderId as string, token: res.body.data.orderAccessToken as string};
}

describe('the report beside the pieces', () => {
  it('is offered with its price, and added to the total only when ticked', async () => {
    const {variantId} = await product({stock: 5});
    const {c, cartId} = await cartWith(variantId);
    const preview = async (reports?: string[]) => (await c.post('/checkout/preview', {cartId, shippingMethodId: 'standard', ...(reports && {reports})})).body.data;
    const without = await preview(), withIt = await preview(['complete']);
    expect(without.reports).toMatchObject([{report: 'complete', pricePaise: '49900', alonePaise: '69900'}]);
    expect(without.breakdown).toMatchObject({addOns: [], totalPaise: '109900'});
    expect(withIt.breakdown).toMatchObject({addOns: [{id: 'complete', amountPaise: '49900'}], subtotalPaise: '100000', totalPaise: '159800'});
    // A report the owner has not approved yet is neither priced nor sold.
    expect((await preview(['compatibility'])).breakdown.totalPaise).toBe('109900');
  });

  it('opens only after payment, on the order page and in the receipt, and closes when all the money is returned', async () => {
    const {c, site, body, orderId, token} = await ordered();
    expect(body.totalPaise).toBe('159800');
    const [, init] = site.mock.calls.find(([url]) => String(url).endsWith('/api/report/staff-gift'))!;
    expect(JSON.parse(String(init!.body))).toMatchObject(report);
    expect(JSON.stringify(body)).not.toContain('shop-pass_1');

    const before = await orderOf(c, orderId, token);
    expect(before.reports).toEqual([{report: 'complete', title: 'Complete Numerology Report', pricePaise: '49900', link: null}]);
    expect(before.lines).toHaveLength(1); // nothing extra for the supplier to pack
    expect((await prisma.orderReport.findFirstOrThrow({where: {orderId}})).linkEncrypted).not.toContain('shop-pass_1');

    await payMock(c, orderId, token);
    expect((await orderOf(c, orderId, token)).reports[0].link).toBe(LINK);
    await runJobs();
    const {email} = await prisma.order.findUniqueOrThrow({where: {id: orderId}});
    const receipt = devMailbox().find((m) => m.to === email && m.tag === 'order_paid')!;
    expect(receipt.html).toContain('shop-pass_1');
    expect(receipt.text).toContain('Complete Numerology Report');

    // Only staff who may see the buyer's details can open the buyer's report.
    const seenBy = async (role: 'FULFILLMENT' | 'SUPPORT') => (await (await staff(role)).get(`/admin/orders/${orderId}`)).body.data.reports[0].link;
    expect([await seenBy('FULFILLMENT'), await seenBy('SUPPORT')]).toEqual([LINK, null]);
    await prisma.order.update({where: {id: orderId}, data: {status: 'REFUNDED'}});
    expect((await orderOf(c, orderId, token)).reports[0].link).toBeNull();
  });

  it('leaves the partner no commission when the pieces are returned and only the report is kept', async () => {
    const affiliateId = ulid(), linkId = ulid();
    await prisma.affiliate.create({data: {id: affiliateId, name: 'Report Partner', status: 'ACTIVE', notes: '', commissionJson: {type: 'PERCENT', percentBp: 1000}, links: {create: {id: linkId, code: ulid(), storefrontId: 'crystal'}}}});
    const {c, orderId, token} = await ordered();
    await prisma.order.update({where: {id: orderId}, data: {affiliateLinkId: linkId}});
    await payMock(c, orderId, token);
    const commission = () => prisma.affiliateCommission.findUniqueOrThrow({where: {orderId}});
    const {amountPaise, status} = await commission();
    expect([amountPaise, status]).toEqual([10_000n, 'PENDING']); // a tenth of the ₹1,000 piece, nothing for the report
    const refund = await (await staff('FINANCE')).post(`/admin/orders/${orderId}/refund`, {amountPaise: '109900', reason: 'Piece returned'}, {'Idempotency-Key': key()});
    expect(refund.status).toBeLessThan(300);
    expect(await commission()).toMatchObject({reversedPaise: amountPaise, status: 'REVERSED'});
  });

  it('has a wrong detail put right before the order is made', async () => {
    const {variantId} = await product({stock: 5});
    const {c, cartId} = await cartWith(variantId);
    website(() => Response.json({error: 'Please enter a valid date of birth.'}, {status: 400}));
    const refused = await checkout(c, cartId, {reports: [report]});
    expect(refused.status).toBe(422);
    expect(refused.body.error.message).toBe('Please enter a valid date of birth.');
    website(() => new Response('', {status: 502}));
    expect((await checkout(c, cartId, {reports: [report]})).status).toBe(503);
    expect(await prisma.orderReport.count({where: {report: 'complete', order: {lines: {some: {variantId}}}}})).toBe(0);
    // The cart is untouched, so the shopper can untick the report and carry on.
    expect((await checkout(c, cartId)).status).toBe(201);
  });

  it('is refused when it is not on sale, or asked for twice', async () => {
    const {variantId} = await product({stock: 5});
    const {c, cartId} = await cartWith(variantId);
    const site = ready();
    expect((await checkout(c, cartId, {reports: [{...report, report: 'mobile'}]})).status).toBe(409);
    expect((await checkout(c, cartId, {reports: [report, report]})).status).toBe(409);
    expect((await checkout(c, cartId, {reports: [{...report, phone: ''}]})).status).toBe(422);
    expect(site.mock.calls.filter(([url]) => String(url).endsWith('/api/report/staff-gift'))).toHaveLength(0);
  });
});
