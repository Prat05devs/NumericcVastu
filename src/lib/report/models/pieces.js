import {AREA_BEADS, AREA_PIECES, BIRTH_STONES, DIRECTIONS, GAURI_SHANKAR, HOME_PIECE, RUDRAKSHA} from '../../../data/remedyPieces.js';
import {REVIEW, chartStatus} from './shared.js';

/** Whether a piece of this number needs a check with Adarshh first: its number is difficult for the chart. */
const needsCheck = (chart, number) => number !== null && REVIEW.includes(chartStatus(chart, number));
/** Of several pieces, the one that suits the chart best and is not in use yet; never one of a difficult number. */
function choose(chart, options, taken = new Set()) {
  const safe = options.filter((o) => !needsCheck(chart, o.number));
  const order = [...safe.filter((o) => o.number !== null && chartStatus(chart, o.number) === 'friend'), ...safe.filter((o) => o.number === null || chartStatus(chart, o.number) !== 'friend')];
  return order.find((o) => !taken.has(o.slug)) || order[0];
}
/** The bead for one area of life. The 5 Mukhi suits everyone, so it stands in when no bead of the area does. */
function areaBead(chart, area) {
  const best = choose(chart, AREA_BEADS[area].map((number) => ({number, ...RUDRAKSHA[number]})));
  return best || (area === 'love' ? {number: null, ...GAURI_SHANKAR} : {number: 3, ...RUDRAKSHA[3]});
}

/**
 * Everything a report recommends from the crystal shop for one chart (data/remedyPieces.js has the pieces):
 * own: the stone and bead of the birth number · beads: each bead once, with every reason for it · areas: a bead and pieces
 * for each area of life · directions: the nine directions of the home, those of the missing numbers first (`focus`).
 */
export function piecesFor(chart) {
  const taken = new Set([BIRTH_STONES[chart.mulank].slug]);
  const areas = Object.fromEntries(Object.entries(AREA_PIECES).map(([area, lists]) => [area, {
    bead: areaBead(chart, area),
    pieces: lists.map(({use, from}) => { const piece = choose(chart, from, taken); taken.add(piece.slug); return {...piece, use}; }),
  }]));
  const beads = new Map();
  const add = (bead, reason, review = false) => { const same = beads.get(bead.slug); if (same) { same.reasons.push(reason); same.review &&= review; } else beads.set(bead.slug, {...bead, reasons: [reason], review}); };
  // The 5 Mukhi (number 3) is worn by everyone, whatever the chart.
  const own = (number, reason) => add({number, ...RUDRAKSHA[number]}, reason, number !== 3 && needsCheck(chart, number));
  own(chart.mulank, {kind: 'mulank', number: chart.mulank});
  if (chart.bhagyank !== chart.mulank) own(chart.bhagyank, {kind: 'bhagyank', number: chart.bhagyank});
  for (const [area, {bead}] of Object.entries(areas)) add(bead, {kind: 'area', area});
  for (const number of chart.missing) own(number, {kind: 'missing', number});
  const directions = [...chart.missing, ...chart.present].map((number) => {
    const {piece, ...place} = DIRECTIONS[number];
    return {number, ...place, focus: !chart.counts[number], piece: needsCheck(chart, piece.number) ? null : piece};
  });
  return {
    own: {stone: {...BIRTH_STONES[chart.mulank], review: needsCheck(chart, chart.mulank)}, bead: beads.get(RUDRAKSHA[chart.mulank].slug)},
    beads: [...beads.values()], areas, directions, home: HOME_PIECE,
  };
}
