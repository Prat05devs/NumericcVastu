import {readChart} from '../../numerology.js';
import {nameNumbers, phoneNumbers} from '../../profileNumbers.js';
import {REPORT_PROFILES} from '../../../data/reportProfiles.js';
import {colours, missingNumbers, remedyKit, remedySet} from './remedies.js';
import {against, allNumbers, issuesOf, REVIEW} from './shared.js';

/** Mobile report: the number's total read beside Mulank, Bhagyank and the name number. Digit pairs are not scored: the client's method has no rule for them. */
export function createMobileReport({dob, name, phone, otherPhones = [], today = new Date()}) {
  const chart = readChart(dob, '', today);
  const names = nameNumbers(name);
  const read = (value) => { const p = phoneNumbers(value, chart.mulank, chart.bhagyank, names.number); return {...p, withName: p.name, ...against(chart, p.number)}; };
  const mobile = read(phone);
  const core = remedySet(chart, chart.mulank);
  const missing = missingNumbers(chart).slice(0, 3).map((m) => ({...m, set: remedySet(chart, m.number)}));
  const issues = [...issuesOf([['phone', mobile]]), ...(REVIEW.includes(mobile.withName) ? [{layer: 'phoneName', core: 'name', coreNumber: names.number, number: mobile.number, result: mobile.withName}] : [])];
  return {dob, generatedAt: today.toISOString(), chart, names, mobile, alternatives: otherPhones.map(read), numbers: allNumbers(chart), profile: REPORT_PROFILES[mobile.number],
    issues, core, missing, colours: colours(chart.compat), kit: remedyKit([core, ...missing.map((m) => m.set)])};
}
