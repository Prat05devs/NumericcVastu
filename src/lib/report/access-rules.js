// Shared by the report form (browser) and the order route (server).
/** A second person's date of birth must be at least this many years ago: phones fill in today's date on a stray tap. */
export const PARTNER_MIN_AGE = 15;
/** A marriage report is for two adults. */
export const MARRIAGE_MIN_AGE = 18;
export const youngerThan = (iso, years, today = new Date()) => new Date(`${iso}T00:00:00`) > new Date(today.getFullYear() - years, today.getMonth(), today.getDate());
export function partnerDobProblem(iso, today = new Date()) {
  if (!iso) return '';
  return youngerThan(iso, PARTNER_MIN_AGE, today) ? `Check the second person’s date of birth: it must be at least ${PARTNER_MIN_AGE} years ago. Clear it if you do not want a two-person comparison.` : '';
}

/** A national number: the calculation leaves out the country code (+91) and a leading 0. */
export function nationalDigits(value) {
  const d = String(value ?? '').replace(/\D/g, '').slice(0, 20);
  return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d;
}
/** Several spellings or numbers typed with commas or on several lines, or a ready list: each one once. */
export const several = (value, clean) => [...new Set(String(value ?? '').split(/[,\r\n]+/).map(clean).filter(Boolean))];
/** All of them fit in one note of a Razorpay order (lib/report/fromOrder.js), so their number and length have limits. */
const SPELLINGS = 5, SPELLING_LENGTH = 40, OTHER_PHONES = 10;
export function othersProblem({otherNames = [], otherPhones = []}) {
  if (otherNames.length > SPELLINGS) return `You can compare up to ${SPELLINGS} other spellings.`;
  if (otherNames.some((name) => name.length > SPELLING_LENGTH)) return `Each spelling can have up to ${SPELLING_LENGTH} letters.`;
  return otherPhones.length > OTHER_PHONES ? `You can compare up to ${OTHER_PHONES} other numbers.` : '';
}
