import {afterEach, describe, expect, it, vi} from 'vitest';
import {Client, staff, prisma, website} from '../support/helpers.js';
import {ulid} from '../../src/lib/ids.js';
import {devMailbox} from '../../src/lib/mail.js';
import {runOutbox} from '../../src/services/jobs.js';

const auth = {Authorization: 'Bearer test-site-bookings-secret-0123456789abcdefghij'};
const booking = (orderId: string, paymentStatus: string, extra: Record<string, unknown> = {}) => ({
  offerId: 'consult-blueprint', offerName: 'Personal Numerology Blueprint Session', kind: 'consultation', currency: 'INR', amountMinor: 1499900,
  environment: 'live', providerOrderId: orderId, paymentStatus, ...extra,
});

describe('main-website bookings', () => {
  it('needs the shared secret', async () => {
    const c = await new Client().init();
    expect((await c.post('/internal/bookings', booking(`order_${ulid()}`, 'CREATED'))).status).toBe(401);
    expect((await c.post('/internal/bookings', booking(`order_${ulid()}`, 'CREATED'), {Authorization: 'Bearer wrong'})).status).toBe(401);
  });

  it('records a checkout, marks it paid once, never moves it backwards and shows it to staff', async () => {
    const site = await new Client().init();
    const orderId = `order_${ulid()}`;
    const customer = {name: 'Riya Sharma', email: 'riya@example.test', phone: '+91 98765 43210'};
    const created = await site.post('/internal/bookings', booking(orderId, 'CREATED', {customer, details: {preferredDate: '2026-11-10'}}), auth);
    expect(created.status).toBe(200);
    expect(created.body.data).toMatchObject({paymentStatus: 'CREATED', created: true});

    // The browser's verified return knows only the ids.
    const paid = await site.post('/internal/bookings', {environment: 'live', providerOrderId: orderId, providerPaymentId: 'pay_123', paymentStatus: 'PAID'}, auth);
    expect(paid.body.data).toMatchObject({id: created.body.data.id, paymentStatus: 'PAID', created: false});
    // The webhook arriving after the browser's confirmation, or a stale failure event, changes nothing.
    expect((await site.post('/internal/bookings', booking(orderId, 'PAID'), auth)).body.data.paymentStatus).toBe('PAID');
    expect((await site.post('/internal/bookings', booking(orderId, 'FAILED', {failureReason: 'late'}), auth)).body.data.paymentStatus).toBe('PAID');
    expect((await site.post('/internal/bookings', booking(orderId, 'REFUNDED'), auth)).body.data.paymentStatus).toBe('REFUNDED');

    const support = await staff('SUPPORT');
    const list = await support.get('/admin/bookings?paymentStatus=REFUNDED');
    const row = list.body.data.find((b: {id: string}) => b.id === created.body.data.id);
    expect(row).toMatchObject({offerName: 'Personal Numerology Blueprint Session', amountMinor: '1499900', customerName: 'Riya Sharma', email: 'r***@e***.test', phone: '••••3210', providerPaymentId: 'pay_123'});
    expect(row.contactRef).toBeUndefined();
    const opened = await support.get(`/admin/bookings/${row.id}`);
    expect(opened.body.data.customer.email).toBe('riya@example.test');
    expect(opened.body.data.details.preferredDate).toBe('2026-11-10');
    expect((await support.patch(`/admin/bookings/${row.id}`, {status: 'CONTACTED'})).body.data.status).toBe('CONTACTED');
  });

  it('a part refund leaves the booking paid and remembers how much was given back', async () => {
    const site = await new Client().init();
    const orderId = `order_${ulid()}`;
    const send = (paymentStatus: string, extra: Record<string, unknown> = {}) => site.post('/internal/bookings', {environment: 'live', providerOrderId: orderId, paymentStatus, ...extra}, auth);
    const saved = async () => { const {paymentStatus, refundedMinor} = await prisma.serviceBooking.findFirstOrThrow({where: {providerOrderId: orderId}}); return [paymentStatus, refundedMinor]; };
    await site.post('/internal/bookings', booking(orderId, 'PAID'), auth);
    expect(await saved()).toEqual(['PAID', 0n]);
    await send('PAID', {refundedMinor: 500000});
    expect(await saved()).toEqual(['PAID', 500000n]);
    await send('PAID', {refundedMinor: 200000}); // an older event arriving late
    await send('PAID');
    expect(await saved()).toEqual(['PAID', 500000n]);
    await send('REFUNDED', {refundedMinor: 1499900});
    expect(await saved()).toEqual(['REFUNDED', 1499900n]);
  });

  it('an id-only update for an unknown order is refused', async () => {
    const site = await new Client().init();
    expect((await site.post('/internal/bookings', {environment: 'live', providerOrderId: `order_${ulid()}`, paymentStatus: 'PAID'}, auth)).status).toBe(422);
  });

  it('a report added to a consultation reaches the customer email and staff', async () => {
    const site = await new Client().init();
    const orderId = `order_${ulid()}`;
    const name = 'Personal Numerology Blueprint Session + Complete Numerology Report';
    const link = 'https://www.numericcvaastu.com/my-report/open?pass=addon-pass&lang=en';
    const {body} = await site.post('/internal/bookings', booking(orderId, 'CREATED', {offerName: name, customer: {name: 'Bump Test', email: 'bump@example.test'}, details: {addOn: 'Complete Numerology Report', reportName: 'Bump Test'}}), auth);
    await site.post('/internal/bookings', {environment: 'live', providerOrderId: orderId, providerPaymentId: 'pay_bump', paymentStatus: 'PAID', reportUrl: link}, auth);
    // The server sends it right after answering, so wait for it rather than running the queue at the same time.
    const mail = await vi.waitFor(() => devMailbox().find((m) => m.to === 'bump@example.test') ?? Promise.reject(new Error('not sent yet')));
    expect(mail.text).toContain(link);
    const support = await staff('SUPPORT');
    expect((await support.get(`/admin/bookings/${body.data.id}/report`)).body.data.customerLink).toBe(link);
    // A consultation booked without the report has none to open.
    const plain = await site.post('/internal/bookings', booking(`order_${ulid()}`, 'PAID'), auth);
    expect((await support.get(`/admin/bookings/${plain.body.data.id}/report`)).status).toBe(404);
  });

  it('a webhook that arrives before the order call still creates the booking with its details', async () => {
    const site = await new Client().init();
    const orderId = `order_${ulid()}`;
    const r = await site.post('/internal/bookings', booking(orderId, 'PAID', {providerPaymentId: 'pay_early', customer: {name: 'Webhook First', email: 'w@example.test'}}), auth);
    expect(r.body.data).toMatchObject({paymentStatus: 'PAID', created: true});
  });
});

describe('website coupons and booking emails', () => {
  const quote = (site: Client, body: Record<string, unknown>) => site.post('/internal/coupons/quote', {offerKind: 'report', amountMinor: 39900, currency: 'INR', ...body}, auth);
  const coupon = (code: string, data: Record<string, unknown>) => prisma.discount.create({data: {id: ulid(), code, type: 'PERCENT', value: 1000n, eligibleRulesJson: {families: [], productIds: [], storefronts: []}, active: true, ...data}});

  it('prices percentage and fixed coupons, respects where and what they apply to, and never goes below ₹1', async () => {
    const site = await new Client().init();
    await coupon('WEB10', {});
    await coupon('FLAT500', {type: 'FIXED', value: 50000n, eligibleRulesJson: {families: ['COURSE'], productIds: [], storefronts: ['website']}});
    await coupon('SHOPONLY', {eligibleRulesJson: {families: [], productIds: [], storefronts: ['crystal']}});
    await coupon('OLD', {endsAt: new Date(Date.now() - 1000)});
    expect((await quote(site, {code: 'web10'})).body.data).toMatchObject({valid: true, code: 'WEB10', discountMinor: '3900', finalMinor: '36000'});
    expect((await quote(site, {code: 'FLAT500'})).body.data.valid).toBe(false); // course-only
    expect((await quote(site, {code: 'FLAT500', offerKind: 'course', amountMinor: 2999900})).body.data).toMatchObject({valid: true, discountMinor: '50000', finalMinor: '2949900'});
    expect((await quote(site, {code: 'FLAT500', offerKind: 'course', amountMinor: 30000})).body.data).toMatchObject({valid: true, finalMinor: '100'});
    expect((await quote(site, {code: 'SHOPONLY'})).body.data.valid).toBe(false);
    expect((await quote(site, {code: 'OLD'})).body.data.valid).toBe(false);
    expect((await quote(site, {code: 'NOPE'})).body.data.valid).toBe(false);
    expect((await site.post('/internal/coupons/quote', {code: 'WEB10', offerKind: 'report', amountMinor: 39900, currency: 'INR'})).status).toBe(401);
  });

  it('a paid booking counts the coupon once and queues one customer and one team email', async () => {
    const site = await new Client().init();
    const d = await coupon(`ONCE${Date.now() % 100000}`, {limitTotal: 5});
    const orderId = `order_${ulid()}`;
    await site.post('/internal/bookings', booking(orderId, 'CREATED', {customer: {name: 'Mail Test', email: 'mail@example.test', phone: '9876500000'}, couponCode: d.code, discountMinor: 150000, listAmountMinor: 1499900, marketingConsent: true}), auth);
    for (const _ of [1, 2]) await site.post('/internal/bookings', {environment: 'live', providerOrderId: orderId, providerPaymentId: 'pay_mail', paymentStatus: 'PAID'}, auth);
    expect((await prisma.discount.findUnique({where: {id: d.id}}))!.redeemedCount).toBe(1);
    const b = await prisma.serviceBooking.findFirst({where: {providerOrderId: orderId}});
    expect(b).toMatchObject({couponCode: d.code, marketingConsent: true});
    const jobs = await prisma.jobOutbox.findMany({where: {dedupeKey: {in: [`site-booking-customer:${b!.id}`, `site-booking-team:${b!.id}`]}}});
    expect(jobs).toHaveLength(2);
    await runOutbox(new Date(Date.now() + 1000));
    const mails = () => devMailbox().filter((m) => m.to === 'mail@example.test' || (m.to === 'team@example.test' && m.subject.includes('Mail Test')));
    await expect.poll(() => mails().length).toBe(2); // the run started by the payment may still be sending one of them
    const mine = mails();
    const customer = mine.find((m) => m.to === 'mail@example.test')!;
    expect(customer.subject).toBe('Booking confirmed: Personal Numerology Blueprint Session');
    expect(customer.text).toContain(`coupon ${d.code} saved ₹1,500`);
    expect(customer.text).toContain('contact you on WhatsApp at 9876500000');
    expect(customer.html).toContain('pay_mail');
    const team = mine.find((m) => m.to === 'team@example.test')!;
    expect(team.subject).toContain('New consultation: Personal Numerology Blueprint Session');
    expect(team.text).toContain('WhatsApp: 9876500000');
  });
});

describe('gift reports from the back office', () => {
  const details = {name: 'Meera Gupta', phone: '9876501234', dob: '1992-03-08', gender: 'female', partnerDob: '', relationshipStatus: 'unspecified'};
  afterEach(() => vi.restoreAllMocks());

  it('makes a free report with download links, without adding a booking, and audits who made it', async () => {
    const site = website(() => Response.json({link: 'https://www.numericcvaastu.com/my-report/open?pass=gift-pass_1&lang=en'}));
    const support = await staff('SUPPORT');
    const bookingsBefore = await prisma.serviceBooking.count();
    const r = await support.post('/admin/bookings/gift-report', details);
    expect(r.status).toBe(200);
    expect(r.body.data.download.en).toMatch(/\/api\/report\/pdf\?pass=gift-pass_1&lang=en&download=1$/);
    expect(r.body.data.download.hi).toMatch(/lang=hi&download=1$/);
    expect(r.body.data.customerLink).toContain('pass=gift-pass_1');
    const [, init] = site.mock.calls.find(([url]) => String(url).endsWith('/api/report/staff-gift'))!;
    expect(new Headers(init?.headers).get('authorization')).toBe(auth.Authorization);
    expect(JSON.parse(String(init?.body))).toMatchObject({name: 'Meera Gupta', dob: '1992-03-08', gender: 'female'});
    expect(await prisma.serviceBooking.count()).toBe(bookingsBefore);
    const logged = await prisma.auditLog.findFirst({where: {action: 'report.gift'}, orderBy: {id: 'desc'}});
    expect(logged?.actorId).toBeTruthy();
    // The audit trail keeps no birth data or contact details.
    expect(JSON.stringify(logged?.changesRedactedJson)).not.toContain('1992');
  });

  it('makes each report in Tools with its own details, and records which one', async () => {
    const site = website(() => Response.json({link: 'https://www.numericcvaastu.com/my-report/open?pass=gift-pass_2&lang=en'}));
    const support = await staff('SUPPORT');
    const {name, dob, phone} = details;
    const requests = [
      {report: 'year-2027', ...details},
      {report: 'name', name, dob, otherNames: 'Meeraa Gupta, Mira Gupta'},
      {report: 'mobile', name, dob, phone, otherPhones: '9812345678'},
      {report: 'compatibility', name, dob, gender: 'female', partnerName: 'Arjun Rao', partnerDob: '1990-05-23', partnerGender: 'male', stage: 'married'},
    ];
    for (const body of requests) {
      expect((await support.post('/admin/bookings/gift-report', body)).status, body.report).toBe(200);
      const [, init] = site.mock.calls.filter(([url]) => String(url).endsWith('/api/report/staff-gift')).at(-1)!;
      expect(JSON.parse(String(init?.body))).toMatchObject(body);
      const logged = await prisma.auditLog.findFirst({where: {action: 'report.gift'}, orderBy: {id: 'desc'}});
      expect(JSON.stringify(logged?.changesRedactedJson)).toContain(body.report);
    }
    // Each report needs its own details, and only known reports are made.
    expect((await support.post('/admin/bookings/gift-report', {report: 'mobile', name, dob})).status).toBe(422);
    expect((await support.post('/admin/bookings/gift-report', {report: 'compatibility', name, dob})).status).toBe(422);
    expect((await support.post('/admin/bookings/gift-report', {report: 'horoscope', ...details})).status).toBe(422);
  });

  it('passes on the website\'s reason when the details cannot make a report', async () => {
    website(() => Response.json({error: 'Please enter a valid date of birth.'}, {status: 400}));
    const r = await (await staff('SUPPORT')).post('/admin/bookings/gift-report', details);
    expect(r.status).toBe(422);
    expect(r.body.error.message).toBe('Please enter a valid date of birth.');
  });

  it('checks the details first and is only for staff who handle requests', async () => {
    const site = website(() => Response.json({link: 'https://x.test/my-report/open?pass=p'}));
    const support = await staff('SUPPORT');
    expect((await support.post('/admin/bookings/gift-report', {...details, dob: '8 March'})).status).toBe(422);
    expect((await (await staff('FINANCE')).post('/admin/bookings/gift-report', details)).status).toBe(403);
    expect([401, 403]).toContain((await (await new Client().init()).post('/admin/bookings/gift-report', details)).status);
    expect(site.mock.calls.filter(([url]) => String(url).endsWith('/api/report/staff-gift'))).toHaveLength(0);
  });
});
