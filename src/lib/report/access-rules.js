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
