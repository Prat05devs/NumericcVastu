import {siteUrl} from '../site.js';
import {issuePass, reportInputs} from './access.js';

const digits = (value) => String(value || '').replace(/\D/g, '').slice(-10);
/** Whether an order paid for the report, on its own or added to a booking (lib/orderBump.js). */
export const orderHasReport = (order) => order?.notes?.offer_id === 'report-full' || order?.notes?.add_on === 'report-full';
/** The report details saved in a Razorpay order's notes when it was created (app/api/report/order, lib/razorpay.js). */
export function inputsFromOrder(order) {
  const notes = order?.notes || {};
  if (notes.add_on) {
    const inputs = reportInputs(JSON.parse(notes.report));
    return {inputs, numbers: [notes.phone, inputs.phone].map(digits).filter(Boolean)};
  }
  const extra = Object.fromEntries(String(notes.details || '').split(' | ').map((part) => part.split(': ')).filter((pair) => pair.length === 2));
  return {
    inputs: reportInputs({name: notes.fullName || notes.name, dob: notes.dob, gender: notes.gender, phone: extra.reportPhone || notes.phone, partnerDob: extra.partnerDob || '', relationshipStatus: extra.relationship || 'unspecified'}),
    numbers: [notes.phone, extra.reportPhone].map(digits).filter(Boolean),
  };
}
export const reportLink = (pass) => `${siteUrl}/my-report/open?pass=${encodeURIComponent(pass)}&lang=en`;
/** The report pass for a paid order, or null if the order has no report. The caller checks the payment first. */
export function reportPassFromOrder(order, paymentId) {
  if (!orderHasReport(order)) return null;
  try {
    const {inputs} = inputsFromOrder(order);
    return issuePass({inputs, orderId: order.id, paymentId, currency: order.currency === 'USD' ? 'USD' : 'INR'});
  } catch {
    return null;
  }
}
/** The same as a ready-to-open link. */
export function reportLinkFromOrder(order, paymentId) {
  const pass = reportPassFromOrder(order, paymentId);
  return pass && reportLink(pass);
}
