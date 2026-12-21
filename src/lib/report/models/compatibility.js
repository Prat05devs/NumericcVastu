import {GRID, NUMBERS, PERIOD_THEME, VEDIC_GRID, pairing, personalYear, readChart} from '../../numerology.js';
import {nameNumbers} from '../../profileNumbers.js';
import {REPORT_PROFILES} from '../../../data/reportProfiles.js';
import {LOVE_PROFILES, LOVE_YEAR_THEMES, PERIOD_LOVE_CONTEXT} from '../../../data/reportGuidance.js';

import {colours, remedyKit, remedySet} from './remedies.js';

export const COUPLE_STAGES = ['considering', 'married'];
const YEARS = 5;

function person({dob, name, gender}, today) {
  const chart = readChart(dob, gender, today);
  const period = chart.life.periods[chart.life.current];
  return {
    dob, gender, chart, names: nameNumbers(name), relationship: REPORT_PROFILES[chart.mulank].relationship, love: LOVE_PROFILES[chart.mulank],
    potential: LOVE_PROFILES[chart.bhagyank].potential, money: REPORT_PROFILES[chart.mulank].money, core: remedySet(chart, chart.mulank),
    period: {...period, planet: NUMBERS[period.n].planet, theme: PERIOD_THEME[period.n], love: PERIOD_LOVE_CONTEXT[period.n]},
  };
}
/** The two core comparisons decide the overall reading; the others add detail. No percentage or score: the client's chart has none. */
function overall(birth, destiny) {
  const kind = (r) => (r === 'friend' ? 'good' : r === 'neutral' ? 'even' : 'care');
  const both = [kind(birth), kind(destiny)];
  if (both.every((k) => k === 'good')) return 'strong';
  if (both.includes('care')) return both.includes('good') ? 'mixed' : 'care';
  return both.includes('good') ? 'good' : 'steady';
}

/** Marriage compatibility: two charts side by side, compared with the client's friend, neutral and enemy chart. */
export function createCompatibilityReport({dob, name, gender = '', partnerDob, partnerName, partnerGender = '', stage = 'considering', today = new Date()}) {
  const a = person({dob, name, gender}, today), b = person({dob: partnerDob, name: partnerName, gender: partnerGender}, today);
  const layers = [
    ['birth', a.chart.mulank, b.chart.mulank], ['destiny', a.chart.bhagyank, b.chart.bhagyank],
    ['birthDestiny', a.chart.mulank, b.chart.bhagyank], ['destinyBirth', a.chart.bhagyank, b.chart.mulank], ['name', a.names.number, b.names.number],
  ].map(([key, one, two]) => ({key, one, two, result: pairing(one, two)}));
  const aMissing = GRID.filter((n) => !a.chart.counts[n]).sort(), bMissing = GRID.filter((n) => !b.chart.counts[n]).sort();
  const both = aMissing.filter((n) => bMissing.includes(n));
  const shared = both.slice(0, 3).map((n) => remedySet(a.chart, n)).map((set, i) => { const other = remedySet(b.chart, both[i]); return {...set, practices: set.practices.map((p, j) => ({...p, review: p.review || other.practices[j].review}))}; });
  const sharedFriendly = a.chart.compat.friend.filter((n) => b.chart.compat.friend.includes(n));
  const from = today.getFullYear();
  return {
    dob, generatedAt: today.toISOString(), stage: COUPLE_STAGES.includes(stage) ? stage : 'considering', people: [a, b], layers, overall: overall(layers[0].result, layers[1].result),
    supportive: layers.filter((l) => l.result === 'friend').length,
    sharedFriendly, colours: colours({friend: sharedFriendly, enemy: []}).use,
    difficult: layers.filter((l) => !['friend', 'neutral'].includes(l.result)), shared, kit: remedyKit([a.core, b.core, ...shared]),
    grids: [a, b].map((p) => ({layout: GRID, counts: p.chart.counts})), vedicGrids: [a, b].map((p) => ({layout: VEDIC_GRID, counts: p.chart.vedicCounts})),
    fills: {fromSecond: aMissing.filter((n) => !bMissing.includes(n)), fromFirst: bMissing.filter((n) => !aMissing.includes(n)), both},
    years: Array.from({length: YEARS}, (_, i) => ({year: from + i, numbers: [a, b].map((p) => personalYear(p.chart.day, p.chart.month, from + i))}))
      .map((y) => ({...y, headings: y.numbers.map((n) => LOVE_YEAR_THEMES[n].heading), relation: pairing(...y.numbers)})),
  };
}
