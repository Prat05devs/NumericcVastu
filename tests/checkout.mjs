import assert from 'node:assert/strict';
import {bumpFor, getPrice, offerCatalog, promoFor, reportOffer, reportOffers} from '../src/data/offers.ts';
import {intakeFor, sessionFields} from '../src/data/intake.js';
import {MAX_NOTES, orderNotes} from '../src/lib/orderNotes.js';

// Razorpay refuses an order with more than 15 notes. Fill in every question of every offer, with a sale running.
const customer = {name: 'Test Visitor', phone: '+91 98765 43210', email: 'test@example.com', city: 'Delhi'};
for (const offer of offerCatalog.offers) {
  const fields = [...(offer.kind === 'consultation' ? sessionFields(offer.id) : []), ...intakeFor(offer).fields].filter((f) => f.type !== 'heading' && f.type !== 'note');
  const details = Object.fromEntries(fields.map((f) => [f.name, 'x'.repeat(300)]));
  const facts = {offer: offer.name, offer_id: offer.id, ...customer, sale: 'Christmas & New Year Sale', discount: 4500};
  const notes = orderNotes(facts, details);
  assert(Object.keys(notes).length <= MAX_NOTES, `${offer.id} has ${Object.keys(notes).length} notes`);
  assert(Object.values(notes).every((v) => typeof v === 'string' && v.length <= 256), `${offer.id} has a note that is too long`);
  assert.equal(notes.offer_id, offer.id);
}
// The report is rebuilt from these notes, so none of its details may be cut (app/api/report/order).
const report = orderNotes({offer: 'Report', offer_id: 'report-full', ...customer, coupon: 'WELCOME10', discount: 70}, {fullName: 'A', dob: '1990-05-23', gender: 'male', reportPhone: '9876543210', partnerDob: '1991-01-01', relationship: 'committed', updates: 'Yes'});
assert.equal(report.dob, '1990-05-23');
assert(report.details.includes('reportPhone: 9876543210') && report.details.includes('partnerDob: 1991-01-01'));


// Every booking offers the report for ₹499; on its own it keeps its price, and it never offers itself.
assert(offerCatalog.offers.every((offer) => getPrice(bumpFor(offer)) === 49900 && getPrice(bumpFor(offer), 'USD') === getPrice(reportOffer, 'USD')));
assert.equal(getPrice(reportOffer), 69900);
assert.deepEqual(reportOffers.slice(1).map((offer) => [offer.report, getPrice(offer), promoFor(offer, new Date('2026-12-26'))?.wasPaise, getPrice(offer, 'USD')]), [['year-2027', 49900, 79900, 1000], ['name', 49900, 79900, 1000], ['mobile', 49900, 79900, 1000]]);
assert(reportOffers.every((offer) => bumpFor(offer) === null));

// The report added at checkout: its note on the order gives back exactly the details the buyer confirmed.
process.env.RAZORPAY_KEY_SECRET ||= 'test-secret';
const {addOnInputs, readPass} = await import('../src/lib/report/access.js');
const {reportDetails, reportNotes, reportPassFromOrder} = await import('../src/lib/report/fromOrder.js');
const inputs = addOnInputs({name: 'Priya Sharma', dob: '1990-05-23', gender: 'female', phone: '+91 98765 43210'});
const paidOrder = {id: 'order_test', currency: 'INR', notes: {offer_id: 'consult-career', phone: customer.phone, add_on: 'report-full', report: JSON.stringify(inputs)}};
assert.deepEqual(readPass(reportPassFromOrder(paidOrder, 'pay_test')).inputs, inputs);
assert.equal(inputs.phone, '9876543210');
assert.equal(reportPassFromOrder({...paidOrder, notes: {offer_id: 'consult-career'}}, 'pay_test'), null, 'no add-on, no report');
assert.equal(addOnInputs(undefined), null);
assert.throws(() => addOnInputs({name: 'Priya', dob: '', phone: '9876543210'}));

// Each report bought on its own, with the longest details its form takes: the notes fit and give every detail back.
const {reportInputs} = await import('../src/lib/report/access.js');
const longest = {name: 'Priya '.repeat(13).trim(), dob: '1990-05-23', gender: 'female', phone: '987654321098765', partnerDob: '1991-01-01', relationshipStatus: 'unspecified',
  otherNames: ['a', 'b', 'c', 'd', 'e'].map((letter) => letter.repeat(40)), otherPhones: [...Array(10).keys()].map((n) => `98765432109876${n}`)};
for (const offer of reportOffers) {
  const bought = reportInputs(offer.report, longest, {strict: true});
  const notes = orderNotes({offer: offer.name, offer_id: offer.id, ...customer, coupon: 'WELCOME10', discount: 70, ...reportNotes(bought)}, reportDetails(bought, true));
  assert(Object.keys(notes).length <= MAX_NOTES && Object.values(notes).every((v) => v.length <= 256), offer.id);
  const pass = readPass(reportPassFromOrder({id: 'order_test', currency: 'INR', notes}, 'pay_test'));
  assert.deepEqual([pass.kind, pass.inputs], [offer.report, bought]);
}
// Bought before the details had a note of their own.
const before = readPass(reportPassFromOrder({id: 'order_test', currency: 'INR', notes: {...report, fullName: 'Priya Sharma'}}, 'pay_test'));
assert.deepEqual([before.kind, before.inputs.phone, before.inputs.partnerDob, before.inputs.relationshipStatus], ['complete', '9876543210', '1991-01-01', 'committed']);

console.log('Checkout verified: order notes fit Razorpay’s limits, and an added report is rebuilt from the paid order.');
