import {readChart, reduce} from '../../numerology.js';
import {CHALDEAN, nameNumbers, soulNumber} from '../../profileNumbers.js';
import {REPORT_PROFILES} from '../../../data/reportProfiles.js';
import {piecesFor} from './pieces.js';
import {colours, remedyKit, remedySet} from './remedies.js';
import {against, allNumbers, issuesOf} from './shared.js';

const LETTERS = Object.entries(CHALDEAN).reduce((groups, [letter, value]) => ({...groups, [value]: [...(groups[value] || []), letter]}), {});

/**
 * Name report: first name, full name and soul energy number, each read beside Mulank and Bhagyank (Adarshh's order),
 * with other spellings compared by the same rules.
 */
export function createNameReport({dob, gender = '', name, otherNames = [], today = new Date()}) {
  const chart = readChart(dob, gender, today);
  const names = nameNumbers(name);
  const read = (value) => {
    const n = value === name ? names : nameNumbers(value), soul = soulNumber(n);
    return {name: n.name, total: n.total, first: against(chart, n.first.number), firstTotal: n.first.total, soul: soul && against(chart, soul.number), ...against(chart, n.number)};
  };
  const current = read(name);
  const core = remedySet(chart, chart.mulank);
  const missing = chart.missing.slice(0, 3).map((number) => ({number, set: remedySet(chart, number)}));
  return {
    dob, generatedAt: today.toISOString(), chart, names, soul: soulNumber(names), letters: LETTERS,
    current, alternatives: otherNames.map(read),
    /** What one more letter of each value would make the full name, before any spelling is chosen. */
    additions: Object.entries(LETTERS).map(([value, letters]) => ({value: Number(value), letters, total: names.total + Number(value), ...against(chart, reduce(names.total + Number(value)))})),
    numbers: allNumbers(chart), profile: REPORT_PROFILES[names.number],
    missingInGrid: !chart.counts[names.number], pieces: piecesFor(chart),
    issues: issuesOf([['nameFirst', current.first], ['nameFull', current], ...(current.soul ? [['soul', current.soul]] : [])]), core, missing, colours: colours(chart.compat), kit: remedyKit([core, ...missing.map((m) => m.set)]),
  };
}
