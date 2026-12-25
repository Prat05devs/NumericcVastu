/**
 * The notes stored on a Razorpay order. Razorpay refuses an order with more than 15 notes, or a note over 256
 * characters, so the booking facts go first, then the most useful reading details while there is room, and
 * everything else shares one `details` note. The full details are always in Admin → Website bookings.
 */
export const MAX_NOTES = 15;
const MAX_LENGTH = 250;
const PRIORITY = ['fullName', 'dob', 'tob', 'pob', 'gender', 'mode', 'preferredDate', 'preferredTime', 'language'];

/** facts: notes the site itself reads back (offer, customer, coupon…); details: the buyer's answers. */
export function orderNotes(facts, details = {}) {
  const notes = Object.fromEntries(Object.entries(facts).map(([key, value]) => [key, String(value ?? '').slice(0, MAX_LENGTH)]));
  const answers = Object.entries(details).filter(([, value]) => value);
  const rank = ([key]) => (PRIORITY.includes(key) ? PRIORITY.indexOf(key) : PRIORITY.length);
  const rest = [];
  for (const [key, value] of answers.sort((a, b) => rank(a) - rank(b))) {
    // One place is kept for the shared `details` note.
    if (PRIORITY.includes(key) && Object.keys(notes).length < MAX_NOTES - 1) notes[key] = String(value).slice(0, MAX_LENGTH);
    else rest.push(`${key}: ${value}`);
  }
  if (rest.length) notes.details = rest.join(' | ').slice(0, MAX_LENGTH);
  return notes;
}
