import {reportOffers} from '../../data/offers.ts';
import {siteUrl} from '../site.js';
import {issuePass, reportInputs} from './access.js';

const digits = (value) => String(value || '').replace(/\D/g, '').slice(-10);
/**
 * The details of a report on the Razorpay order that pays for it, so it can be made again from Razorpay's own record.
 * A note holds 256 characters: the person goes in `report`, the spellings or numbers to compare in `others`.
 */
export function reportNotes({otherNames, otherPhones, ...person}) {
  const others = otherNames?.length ? {otherNames} : otherPhones?.length ? {otherPhones} : null;
  return {report: JSON.stringify(person), ...(others && {others: JSON.stringify(others)})};
}
/** The same details as staff read them with the booking. */
export const reportDetails = (inputs, updates) => ({
  fullName: inputs.name, dob: inputs.dob, gender: inputs.gender || 'not given', reportPhone: inputs.phone || '', partnerDob: inputs.partnerDob || '', relationship: inputs.relationshipStatus || '',
  otherNames: (inputs.otherNames || []).join(', '), otherPhones: (inputs.otherPhones || []).join(', '), updates: updates ? 'Yes' : 'No',
});
function savedInputs(notes) {
  if (notes.report) return {...JSON.parse(notes.report), ...(notes.others && JSON.parse(notes.others))};
  // Complete reports ordered before 26 December 2026 have their details in separate notes; their buyers can reopen them for a year.
  const extra = Object.fromEntries(String(notes.details || '').split(' | ').map((part) => part.split(': ')).filter((pair) => pair.length === 2));
  return {name: notes.fullName || notes.name, dob: notes.dob, gender: notes.gender, phone: extra.reportPhone || notes.phone, partnerDob: extra.partnerDob, relationshipStatus: extra.relationship};
}
/** The report an order paid for, on its own or added to a booking (lib/orderBump.js), or null. `numbers`: the phone numbers that may ask for it. */
export function reportFromOrder(order) {
  const notes = order?.notes || {};
  const kind = reportOffers.find((offer) => offer.id === (notes.add_on || notes.offer_id))?.report;
  if (!kind) return null;
  try {
    const inputs = reportInputs(kind, savedInputs(notes));
    return {kind, inputs, numbers: [notes.phone, inputs.phone].map(digits).filter(Boolean)};
  } catch {
    return null;
  }
}
export const reportLink = (pass) => `${siteUrl}/my-report/open?pass=${encodeURIComponent(pass)}&lang=en`;
/** The report pass for a paid order, or null if the order has no report. The caller checks the payment first. */
export function reportPassFromOrder(order, paymentId) {
  const report = reportFromOrder(order);
  return report && issuePass({kind: report.kind, inputs: report.inputs, orderId: order.id, paymentId, currency: order.currency === 'USD' ? 'USD' : 'INR'});
}
/** The same as a ready-to-open link. */
export function reportLinkFromOrder(order, paymentId) {
  const pass = reportPassFromOrder(order, paymentId);
  return pass && reportLink(pass);
}
