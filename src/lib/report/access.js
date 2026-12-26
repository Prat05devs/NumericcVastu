import {createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual} from 'node:crypto';
import {REPORT_MODELS} from './models/index.js';
import {MARRIAGE_MIN_AGE, nationalDigits, othersProblem, partnerDobProblem, several, youngerThan} from './access-rules.js';

/**
 * Paid-report access, with no database: the order route binds the Razorpay order to the buyer's details with an
 * HMAC; once Razorpay's payment signature checks out, the access route issues an encrypted pass holding those
 * details. The PDF route opens only with a valid pass, so the report is generated only for a verified payment.
 * Keys are derived from RAZORPAY_KEY_SECRET (server-only, fixed into the build like the other payment settings).
 */
const PASS_DAYS = 365; // the buyer can reopen and re-download the report for a year
const root = () => {
  const secret = process.env.REPORT_ACCESS_SECRET || process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw Object.assign(new Error('Online payment is being set up.'), {status: 409});
  return secret;
};
const key = (purpose) => Buffer.from(hkdfSync('sha256', root(), 'numericcvaastu-report', purpose, 32));
const b64u = (buf) => Buffer.from(buf).toString('base64url');

// Quotes and backslashes would double in length inside a Razorpay note; no name, date or number has them.
const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f"\\]/g, ' ').trim().slice(0, max);
const gender = (value) => (['male', 'female'].includes(value) ? value : '');

const person = (body) => ({name: text(body.name, 80), dob: text(body.dob, 10), gender: gender(body.gender)});
/** The details each report is made from (lib/report/models). */
const INPUTS = {
  complete: (body) => ({...person(body), phone: nationalDigits(body.phone), partnerDob: text(body.partnerDob, 10), relationshipStatus: text(body.relationshipStatus, 20) || 'unspecified'}),
  'year-2027': (body) => INPUTS.complete(body),
  name: (body) => ({...person(body), otherNames: several(body.otherNames, (name) => text(name, 80))}),
  mobile: (body) => ({...person(body), phone: nationalDigits(body.phone), otherPhones: several(body.otherPhones, nationalDigits)}),
  compatibility: (body) => ({...person(body), partnerName: text(body.partnerName, 80), partnerDob: text(body.partnerDob, 10), partnerGender: gender(body.partnerGender), stage: text(body.stage, 20)}),
};
/** What to change in the details before a new report is made, or ''. */
function problemWith(kind, inputs) {
  if (kind === 'compatibility') {
    if (!inputs.partnerName || !inputs.partnerDob) return 'Enter the second person’s name and date of birth.';
    if ([inputs.dob, inputs.partnerDob].some((dob) => youngerThan(dob, MARRIAGE_MIN_AGE))) return `Both people must be at least ${MARRIAGE_MIN_AGE} years old.`;
    return '';
  }
  return partnerDobProblem(inputs.partnerDob);
}
/**
 * The details of one report, cleaned and checked by building the report once; throws with the reason to show.
 * strict: new reports only. A paid order is always rebuilt as it was bought.
 */
export function reportInputs(kind, body, {strict = false} = {}) {
  const fail = (message) => { throw Object.assign(new Error(message), {status: 400}); };
  if (!Object.hasOwn(INPUTS, kind)) fail('Choose a report.');
  const inputs = INPUTS[kind](body ?? {});
  if (!inputs.name || !inputs.dob || inputs.phone === '') fail(inputs.phone === '' ? 'Enter your name, date of birth and phone number.' : 'Enter the name and date of birth.');
  // The limit on lists always holds, before anything is worked out: this also runs on unpaid requests.
  const problem = othersProblem(inputs) || (strict && problemWith(kind, inputs));
  if (problem) fail(problem);
  try { REPORT_MODELS[kind](inputs); } catch (error) { fail(error.message || 'Please check the details.'); }
  return inputs;
}
/** The report added to a booking at checkout: null when it was not ticked; throws with the reason when a detail is wrong. */
export const addOnInputs = (body) => (body ? reportInputs('complete', {name: body.name, dob: body.dob, gender: body.gender, phone: body.phone}, {strict: true}) : null);
/** Which report, and every detail of it: a payment opens exactly what was ordered. */
const digest = (kind, i) => createHash('sha256').update(JSON.stringify([i.dob, i.gender, i.name, i.phone, i.partnerDob, i.relationshipStatus, ...(kind === 'complete' ? [] : [kind, i.otherNames, i.otherPhones])])).digest('hex');

export const bindOrder = (orderId, kind, inputs) => createHmac('sha256', key('bind')).update(`${orderId}|${digest(kind, inputs)}`).digest('hex');
export function checkBinding(orderId, kind, inputs, binding) {
  const a = Buffer.from(bindOrder(orderId, kind, inputs)), b = Buffer.from(String(binding || ''));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** kind: which report the pass opens (lib/report/models). Passes issued before there were several carry none and mean the complete report. */
export function issuePass({inputs, orderId, paymentId, currency, kind = 'complete'}) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key('pass'), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify({k: kind, i: inputs, o: orderId, p: paymentId, c: currency, t: Date.now()}), 'utf8'), cipher.final()]);
  return b64u(Buffer.concat([iv, cipher.getAuthTag(), body]));
}
export function readPass(pass) {
  try {
    const raw = Buffer.from(String(pass || ''), 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key('pass'), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const data = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8'));
    if (Date.now() - data.t > PASS_DAYS * 86_400_000) return null;
    return {kind: Object.hasOwn(REPORT_MODELS, data.k ?? '') ? data.k : 'complete', inputs: data.i, orderId: data.o, paymentId: data.p, currency: data.c === 'USD' ? 'USD' : 'INR', issuedAt: data.t};
  } catch {
    return null;
  }
}
