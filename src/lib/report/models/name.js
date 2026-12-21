import {readChart, reduce} from '../../numerology.js';
import {CHALDEAN, nameNumbers} from '../../profileNumbers.js';
import {REPORT_PROFILES} from '../../../data/reportProfiles.js';
import {colours, missingNumbers, remedyKit, remedySet} from './remedies.js';
import {against, allNumbers, issuesOf} from './shared.js';

const LETTERS = Object.entries(CHALDEAN).reduce((groups, [letter, value]) => ({...groups, [value]: [...(groups[value] || []), letter]}), {});

/** Name report: the Chaldean name number read beside the birth numbers, with other spellings compared by the same rules. */
export function createNameReport({dob, name, otherNames = [], today = new Date()}) {
  const chart = readChart(dob, '', today);
  const names = nameNumbers(name);
  const read = (value) => { const n = value === name ? names : nameNumbers(value); return {name: n.name, total: n.total, first: against(chart, n.first.number), firstTotal: n.first.total, ...against(chart, n.number)}; };
  const current = read(name);
  const core = remedySet(chart, chart.mulank);
  const missing = missingNumbers(chart).slice(0, 3).map((m) => ({...m, set: remedySet(chart, m.number)}));
  return {
    dob, generatedAt: today.toISOString(), chart, names, letters: LETTERS,
    current, alternatives: otherNames.map(read),
    /** What one more letter of each value would make the full name, before any spelling is chosen. */
    additions: Object.entries(LETTERS).map(([value, letters]) => ({value: Number(value), letters, total: names.total + Number(value), ...against(chart, reduce(names.total + Number(value)))})),
    numbers: allNumbers(chart), profile: REPORT_PROFILES[names.number],
    missingInGrid: !chart.counts[names.number],
    issues: issuesOf([['nameFull', current], ['nameFirst', current.first]]), core, missing, colours: colours(chart.compat), kit: remedyKit([core, ...missing.map((m) => m.set)]),
  };
}
