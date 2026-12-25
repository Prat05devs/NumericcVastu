import assert from 'node:assert/strict';
import {bumpFor, getPrice, offerCatalog, reportOffer} from '../src/data/offers.ts';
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
assert.equal(bumpFor(reportOffer), null);

// The report added at checkout: its note on the order gives back exactly the details the buyer confirmed.
process.env.RAZORPAY_KEY_SECRET ||= 'test-secret';
const {addOnInputs, readPass} = await import('../src/lib/report/access.js');
const {reportPassFromOrder} = await import('../src/lib/report/fromOrder.js');
const inputs = addOnInputs({name: 'Priya Sharma', dob: '1990-05-23', gender: 'female', phone: '+91 98765 43210'});
const paidOrder = {id: 'order_test', currency: 'INR', notes: {offer_id: 'consult-career', phone: customer.phone, add_on: 'report-full', report: JSON.stringify(inputs)}};
assert.deepEqual(readPass(reportPassFromOrder(paidOrder, 'pay_test')).inputs, inputs);
assert.equal(inputs.phone, '9876543210');
assert.equal(reportPassFromOrder({...paidOrder, notes: {offer_id: 'consult-career'}}, 'pay_test'), null, 'no add-on, no report');
assert.equal(addOnInputs(undefined), null);
assert.throws(() => addOnInputs({name: 'Priya', dob: '', phone: '9876543210'}));

console.log('Checkout verified: order notes fit Razorpay’s limits, and an added report is rebuilt from the paid order.');
