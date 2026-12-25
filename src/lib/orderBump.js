import {getPrice} from '../data/offers';
import {bestSale} from './saleMath';

/**
 * The report added to a course or consultation at checkout (bumpFor in data/offers.ts). It is paid in the same
 * order as the booking, so its details travel with that order and the report is issued from there once paid.
 */
/** What the buyer pays for one item today: the catalogue price less any running sale that covers it. */
export function priceToday(offer, currency, sales) {
  const listMinor = getPrice(offer, currency);
  const discountMinor = bestSale(sales, offer, listMinor, currency)?.discountMinor || 0;
  return {listMinor, discountMinor, amountMinor: listMinor - discountMinor};
}
export const orderName = (offer, bump) => (bump ? `${offer.name} + ${bump.name}` : offer.name);

/** Kept on the Razorpay order: enough to rebuild the report (lib/report/fromOrder.js). `report` is validated reportInputs. */
export const bumpNotes = (bump, {name, dob, gender, phone}) => ({add_on: bump.id, report: JSON.stringify({name, dob, gender, phone})});
/** The report note back again, for the booking record; a missing or damaged note never stops a payment being recorded. */
export function readBumpNote(note) {
  try { const {name = '', dob = '', gender = '', phone = ''} = JSON.parse(note); return {name, dob, gender, phone}; } catch { return {name: '', dob: '', gender: '', phone: ''}; }
}
/** Shown to staff with the booking. */
export const bumpDetails = (bump, {name, dob, phone}) => ({addOn: bump.name, reportName: name, reportDob: dob, reportPhone: phone});
