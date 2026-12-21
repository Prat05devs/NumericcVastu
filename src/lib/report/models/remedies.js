import {NUMBERS, relation} from '../../numerology.js';
import {REVIEW} from './shared.js';
import {MISSING_REMEDIES} from '../../../data/remedies.js';
import {FIVE_PRACTICES} from '../../../data/reportReadings.js';
import {REMEDY_FOCUS, REMEDY_PRACTICES} from '../../../data/reportGuidance.js';

/** Items a person wears or places, which NumericcVaastu can supply; the rest are practices that cost nothing. */
export const isItem = (practice) => ['wear', 'place'].includes(practice.kind);

/**
 * Everything the client's method offers for one number: a daily habit, prayer or service, and items to wear or place.
 * An item whose number is difficult for this chart is marked for a check with Adarshh before buying.
 */
export function remedySet(chart, number) {
  const practices = [...REMEDY_PRACTICES, ...FIVE_PRACTICES].filter((p) => p.triggers.some((t) => t.number === number));
  const review = [chart.mulank, chart.bhagyank].some((core) => REVIEW.includes(relation(core, number)));
  return {
    number, planet: NUMBERS[number].planet, day: NUMBERS[number].day, habit: REMEDY_FOCUS[number].how,
    practices: practices.map(({id, title, kind, how, rhythm}) => ({id, title, kind, how, rhythm, number, review: review && isItem({kind})})),
    // Numbers without a detailed remedy in the client's sample use the introductory ones.
    simple: practices.length ? [] : MISSING_REMEDIES[number],
  };
}
/** Colours to use and to avoid: those of the friendly and the enemy numbers, as on the client's colour sheet. */
export const colours = (compat) => ({
  use: [...new Set(compat.friend.map((n) => NUMBERS[n].colour))], avoid: [...new Set(compat.enemy.map((n) => NUMBERS[n].colour))],
});
/** Numbers missing from a grid, those absent from both grids first. */
export const missingNumbers = (chart) => [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({number: n, grids: [...(chart.counts[n] ? [] : ['Lo Shu']), ...(chart.vedicCounts[n] ? [] : ['Vedic'])]}))
  .filter((m) => m.grids.length).sort((a, b) => b.grids.length - a.grids.length || a.number - b.number);

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
/** One kit from several sets: each practice once, prayers by weekday, and the items to get. */
export function remedyKit(sets) {
  const all = [...new Map(sets.flatMap((s) => s.practices).map((p) => [p.id, p])).values()];
  const free = all.filter((p) => !isItem(p));
  const dayOf = (p) => DAYS.find((d) => p.rhythm.includes(d));
  return {
    items: all.filter(isItem),
    daily: [...free.filter((p) => !dayOf(p)).map((p) => p.how), ...new Set(sets.flatMap((s) => s.simple))],
    week: DAYS.map((day) => ({day, practices: free.filter((p) => dayOf(p) === day)})).filter((d) => d.practices.length),
  };
}
