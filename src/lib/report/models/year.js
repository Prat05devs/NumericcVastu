import {createFullReport} from '../../fullReport.js';
import {NUMBERS, personalYear, reduce, reductionSteps, relation} from '../../numerology.js';
import {piecesFor} from './pieces.js';
import {colours, remedyKit, remedySet} from './remedies.js';
import {YEAR_OUTLOOKS} from '../../../data/yearOutlooks.js';
import {YEAR_READINGS} from '../../../data/yearReadings.js';

const YEAR = 2027;
const sum = (value) => [...String(value)].reduce((total, digit) => total + Number(digit), 0);

/** Life periods (Maha Dasha) running in the year. A period changes on the birthday, so a year can hold two. */
function periodsIn(year, {day, month}, periods) {
  const first = new Date(year, 0, 1), last = new Date(year, 11, 31), birthday = new Date(year, month - 1, day);
  return periods.filter((p) => p.from <= year && p.to >= year).map((p) => ({
    ...p, planet: NUMBERS[p.n].planet,
    starts: p.from === year ? birthday : first,
    ends: p.to === year ? new Date(year, month - 1, day - 1) : last,
  })).filter((p) => p.starts <= p.ends);
}

/**
 * "How your 2027 will be": the complete report's numbers read for one calendar year. Every calculation is one the complete
 * report already uses (personal year, Maha Dasha, compatibility chart, grids); the birth-number reading is Adarshh's own.
 */
export function createYearReport(inputs) {
  const base = createFullReport(inputs);
  const {chart: c, names, mobile, partner} = base;
  const outlook = YEAR_OUTLOOKS[YEAR];
  const personal = personalYear(c.day, c.month, YEAR);
  const layers = [
    ['mulank', c.mulank], ['bhagyank', c.bhagyank], ['name', names.number], ['phone', mobile.number], ['personalYear', personal],
  ].map(([key, number]) => ({key, number, relation: relation(number, outlook.number)}));
  const periods = periodsIn(YEAR, c, base.periods);
  // What calls on a number in this year. Missing numbers of the Lo Shu grid come in this order: the year's own number, the
  // personal year's, the running period's, then the rest.
  const calls = [['year', outlook.number], ['personalYear', personal], ...periods.map((p) => ['period', p.n])];
  const rank = (number) => { const i = calls.findIndex(([, n]) => n === number); return i < 0 ? calls.length : i; };
  const missing = [...c.missing].sort((a, b) => rank(a) - rank(b)).map((number) => ({number, calledBy: calls[rank(number)]?.[0], set: remedySet(c, number)}));
  const core = remedySet(c, c.mulank);
  const partnerYear = partner && personalYear(partner.chart.day, partner.chart.month, YEAR);
  return {
    ...base, year: YEAR, universal: outlook.number, layers, periods, calls, pieces: piecesFor(c),
    difficult: layers.filter((l) => l.key !== 'mulank' && l.relation === 'enemy'), missing, core, colours: colours(c.compat), kit: remedyKit([core, ...missing.slice(0, 3).map((m) => m.set)]),
    personal: {number: personal, ...YEAR_READINGS[personal], withBirth: relation(c.mulank, personal), working: `${c.mulank} + ${c.monthNumber} + ${reduce(sum(YEAR))} = ${reductionSteps(c.mulank + c.monthNumber + reduce(sum(YEAR))).join(' → ')}`},
    universalWorking: `${[...String(YEAR)].join(' + ')} = ${reductionSteps(sum(YEAR)).join(' → ')}`,
    birthReading: outlook.mulanks[c.mulank],
    areas: outlook.areas.filter((area) => area.mulanks.includes(c.mulank)),
    partner: partner && {...partner, personal: {number: partnerYear, ...YEAR_READINGS[partnerYear]}, yearPairing: relation(personal, partnerYear)},
  };
}
