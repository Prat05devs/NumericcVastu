import {combine, relation} from '../../numerology.js';

/** How one number sits with a whole chart, by the client's combined Mulank and Bhagyank rule (numerology.js combine). */
export function chartStatus(chart, number) {
  const lists = combine(chart.mulank, chart.bhagyank);
  return Object.keys(lists).find((kind) => lists[kind].includes(number));
}
/** A number beside Mulank, Bhagyank and both together: the comparison every name and phone reading uses. */
export const against = (chart, number) => ({number, cores: {mulank: chart.mulank, bhagyank: chart.bhagyank}, mulank: relation(chart.mulank, number), bhagyank: relation(chart.bhagyank, number), status: chartStatus(chart, number)});
/** Numbers 1–9 with the chart's verdict on each. */
export const allNumbers = (chart) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((number) => against(chart, number));
/** Results that call for a remedy. */
export const REVIEW = ['enemy', 'shortTerm'];
/** Each place where a name or phone number meets Mulank or Bhagyank badly, so the report can answer it with a remedy. */
export const issuesOf = (readings) => readings.flatMap(([layer, r]) => ['mulank', 'bhagyank'].filter((core) => REVIEW.includes(r[core]))
  .map((core) => ({layer, core, coreNumber: r.cores[core], number: r.number, result: r[core]})));
