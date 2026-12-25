import {createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, timingSafeEqual} from 'node:crypto';
import {createFullReport} from '../fullReport.js';
import {REPORT_MODELS} from './models/index.js';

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

const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
/** The details a report is made from, validated by building the report once. */
import {MARRIAGE_MIN_AGE, partnerDobProblem, youngerThan} from './access-rules.js';
export {partnerDobProblem};
/** strict: new orders only. A paid order is always rebuilt as it was bought. */
export function reportInputs(body, {strict = false} = {}) {
  const inputs = {
    dob: text(body?.dob, 10), gender: ['male', 'female'].includes(body?.gender) ? body.gender : '',
    name: text(body?.name, 80), phone: text(body?.phone, 20).replace(/\D/g, ''),
    partnerDob: text(body?.partnerDob, 10), relationshipStatus: text(body?.relationshipStatus, 20) || 'unspecified',
  };
  if (strict && partnerDobProblem(inputs.partnerDob)) throw Object.assign(new Error(partnerDobProblem(inputs.partnerDob)), {status: 400});
  if (!inputs.name || !inputs.phone) throw Object.assign(new Error('Enter your name and phone number in the calculator first.'), {status: 400});
  try { createFullReport(inputs); } catch (error) { throw Object.assign(new Error(error.message || 'Please check your details.'), {status: 400}); }
  return inputs;
}
const lines = (value, clean, most = 5) => [...new Set(text(String(value ?? '').replace(/[\r\n]+/g, ','), 300).split(',').map(clean).filter(Boolean))].slice(0, most);
const gender = (value) => (['male', 'female'].includes(value) ? value : '');
/** A national number: spaces, a country code (+91) and a leading 0 are dropped, since the calculation leaves them out. */
const phoneDigits = (value) => { const d = text(value, 20).replace(/\D/g, ''); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d; };
/** The details each back-office report is made from. */
const STAFF_INPUTS = {
  complete: (body) => reportInputs({...body, phone: phoneDigits(body.phone)}, {strict: true}),
  'year-2027': (body) => STAFF_INPUTS.complete(body),
  name: (body) => ({name: text(body.name, 80), dob: text(body.dob, 10), otherNames: lines(body.otherNames, (n) => n.trim().slice(0, 80))}),
  mobile: (body) => ({name: text(body.name, 80), dob: text(body.dob, 10), phone: phoneDigits(body.phone), otherPhones: lines(body.otherPhones, phoneDigits, 10)}),
  compatibility: (body) => ({name: text(body.name, 80), dob: text(body.dob, 10), gender: gender(body.gender), partnerName: text(body.partnerName, 80), partnerDob: text(body.partnerDob, 10), partnerGender: gender(body.partnerGender), stage: text(body.stage, 20)}),
};
/** Checks a staff request by building the report once; throws with the reason to show. */
export function staffInputs(kind, body) {
  const fail = (message) => { throw Object.assign(new Error(message), {status: 400}); };
  if (!Object.hasOwn(STAFF_INPUTS, kind)) fail('Choose a report.');
  const inputs = STAFF_INPUTS[kind](body ?? {});
  if (!inputs.name || !inputs.dob) fail('Enter the name and date of birth.');
  if (kind === 'compatibility') {
    if (!inputs.partnerName || !inputs.partnerDob) fail('Enter the second person’s name and date of birth.');
    if ([inputs.dob, inputs.partnerDob].some((dob) => youngerThan(dob, MARRIAGE_MIN_AGE))) fail(`Both people must be at least ${MARRIAGE_MIN_AGE} years old.`);
  }
  try { REPORT_MODELS[kind](inputs); } catch (error) { fail(error.message || 'Please check the details.'); }
  return inputs;
}
/** The report added to a booking at checkout: null when it was not ticked; throws with the reason when a detail is wrong. */
export const addOnInputs = (body) => (body ? reportInputs({name: body.name, dob: body.dob, gender: body.gender, phone: phoneDigits(body.phone)}, {strict: true}) : null);
const digest = (inputs) => createHash('sha256').update(JSON.stringify([inputs.dob, inputs.gender, inputs.name, inputs.phone, inputs.partnerDob, inputs.relationshipStatus])).digest('hex');

export const bindOrder = (orderId, inputs) => createHmac('sha256', key('bind')).update(`${orderId}|${digest(inputs)}`).digest('hex');
export function checkBinding(orderId, inputs, binding) {
  const a = Buffer.from(bindOrder(orderId, inputs)), b = Buffer.from(String(binding || ''));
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
