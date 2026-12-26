import {readChart} from '../../numerology.js';
import {nameNumbers, phoneNumbers} from '../../profileNumbers.js';
import {AVOID_DOUBLES, KING_TOTALS, PAIR_CONDITIONS, PREFERRED_TOTALS, REPEATS, pairOf} from '../../../data/mobileMethod.js';
import {piecesFor} from './pieces.js';
import {colours, remedyKit, remedySet} from './remedies.js';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Best to worst. */
const ORDER = ['lucky', 'neutral', 'mixed', 'enemy', 'strongEnemy'];
const relationTo = (king, number) => ORDER.find((kind) => KING_TOTALS[king][kind]?.includes(number));
/** How a chart treats a total: lucky only when Mulank and Bhagyank both find it lucky, otherwise the harder of the two results. */
const judge = ({mulank, bhagyank}, number) => ORDER[Math.max(...[mulank, bhagyank].map((core) => ORDER.indexOf(relationTo(core, number))))];
const isEnemy = (relation) => ['enemy', 'strongEnemy'].includes(relation);

/** What the pair rules need to know about the person: how often each digit comes in the birth date, the day and the initial. */
const personOf = ({dob, name}) => ({
  day: Number(dob.slice(8)), initial: name[0].toUpperCase(),
  dob: Object.fromEntries([0, ...DIGITS].map((d) => [d, dob.split(String(d)).length - 1])),
});
const conditionsOn = (pair, person) => PAIR_CONDITIONS.filter((c) => c.pairs.includes(pair) && c.applies(person));
const isAvoided = (pair, person) => { const p = pairOf(pair); return Boolean(p) && (p.kind === 'negative' || Boolean(p.avoid) || conditionsOn(pair, person).some((c) => c.bars)); };

/** Every pair of neighbouring digits, once each, with its order in the number kept (45 and 54 share one reading). */
function readPairs(digits, person) {
  const found = new Map();
  for (let i = 1; i < digits.length; i++) {
    const pair = digits.slice(i - 1, i + 1), reading = pairOf(pair);
    if (!reading) continue; // doubles are read as repeats; the method has no meaning for pairs with a zero
    const same = found.get(reading);
    if (same) { if (!same.pairs.includes(pair)) same.pairs.push(pair); continue; }
    found.set(reading, {...reading, pairs: [pair]});
  }
  return [...found.values()].map((p) => ({...p, avoid: p.pairs.some((pair) => isAvoided(pair, person)), conditions: [...new Set(p.pairs.flatMap((pair) => conditionsOn(pair, person)))].map((c) => c.text)}));
}
/** Digits that come twice in a row, or three or more times anywhere. Only the second kind has a significant effect. */
function readRepeats(digits, person) {
  return [0, ...DIGITS].map((digit) => {
    const count = digits.split(String(digit)).length - 1;
    const run = Math.max(0, ...(digits.match(new RegExp(`${digit}+`, 'g')) || []).map((s) => s.length));
    const strong = count >= 3;
    return {digit, count, run, strong, ...REPEATS[digit], conditions: run >= 2 ? conditionsOn(`${digit}${digit}`, person).map((c) => c.text) : [],
      avoid: run >= 3 || (run === 2 && AVOID_DOUBLES.includes(digit))};
  }).filter((r) => r.run >= 2 || (r.strong && r.digit));
}
/** One mobile number read by the whole method. `marks` counts its pairs on the avoid list (999 holds two). */
function readMobile(phone, chart, person) {
  const {digits, total, number, values} = phoneNumbers(phone, chart.mulank, chart.bhagyank);
  const pairs = readPairs(digits, person), repeats = readRepeats(digits, person);
  const marked = [...pairs.filter((p) => p.avoid).flatMap((p) => p.pairs), ...repeats.filter((r) => r.avoid).map((r) => String(r.digit).repeat(r.run))];
  const result = judge(chart, number), rank = PREFERRED_TOTALS[number]?.order.indexOf(total) ?? -1;
  const verdict = isEnemy(result) ? 'enemy' : result === 'mixed' ? 'mixed' : `${result}${marked.length ? 'Marked' : 'Clean'}`;
  return {digits, total, number, values, result, mulank: relationTo(chart.mulank, number), bhagyank: relationTo(chart.bhagyank, number), preferred: Boolean(PREFERRED_TOTALS[number]), rank, pairs, repeats, marked, marks: marked.reduce((sum, m) => sum + m.length - 1, 0), verdict};
}
const isHard = ({result}) => !['lucky', 'neutral'].includes(result);
/** Best first: no enemy totals, then nothing on the avoid list, then a lucky total, a preferred one and the fewest pairs to avoid. */
const byChoice = (a, b) => isHard(a) - isHard(b) || Boolean(a.marks) - Boolean(b.marks) || ORDER.indexOf(a.result) - ORDER.indexOf(b.result) || b.preferred - a.preferred || a.marks - b.marks;

/** Mobile report by Adarshh's master sheet (data/mobileMethod.js): the total for the chart, every digit pair, repeats and the avoid list. */
export function createMobileReport({dob, gender = '', name, phone, otherPhones = [], today = new Date()}) {
  const chart = readChart(dob, gender, today);
  const names = nameNumbers(name);
  const person = personOf({dob, name: names.name});
  const mobile = readMobile(phone, chart, person);
  const alternatives = otherPhones.map((other) => readMobile(other, chart, person)).sort(byChoice);
  const totals = ORDER.map((kind) => ({kind, numbers: DIGITS.filter((n) => judge(chart, n) === kind)})).filter((t) => t.numbers.length);
  const choose = DIGITS.filter((n) => PREFERRED_TOTALS[n] && judge(chart, n) === 'lucky').map((number) => ({number, ...PREFERRED_TOTALS[number]}));
  const hard = totals.filter((t) => !['lucky', 'neutral'].includes(t.kind)).flatMap((t) => t.numbers).sort();
  const core = remedySet(chart, chart.mulank);
  const missing = chart.missing.slice(0, 2).map((number) => ({number, set: remedySet(chart, number)}));
  return {
    dob, generatedAt: today.toISOString(), chart, names, mobile, alternatives, pieces: piecesFor(chart),
    /** How often each digit comes in the number, to place it on the Lo Shu grid. */
    phoneCounts: Object.fromEntries(DIGITS.map((d) => [d, mobile.digits.split(String(d)).length - 1])),
    issues: {total: isHard(mobile), pairs: mobile.pairs.filter((p) => p.avoid), repeats: mobile.repeats.filter((r) => r.avoid || (r.strong && AVOID_DOUBLES.includes(r.digit)))},
    /** Totals to look for (lucky and on the preferred list), and every total by result. */
    choose, totals,
    /** Which digits may stand next to each other in this person's number. */
    next: DIGITS.map((digit) => { const allowed = (kind) => DIGITS.filter((d) => pairOf(`${digit}${d}`)?.kind === kind && !isAvoided(`${digit}${d}`, person)); return {digit, good: allowed('good'), fine: allowed('neutral')}; }),
    core, missing, colours: colours({friend: choose.map((c) => c.number), enemy: hard}), kit: remedyKit([core, ...missing.map((m) => m.set)]),
  };
}
