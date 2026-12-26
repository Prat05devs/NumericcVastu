import LocalizedContent from '../../i18n/LocalizedContent';
import {GRID, MISSING, NUMBERS, REPEATS} from '../../lib/numerology';
import {Calc, Facts, list} from './parts';

/** The cells of one number grid: how often each number comes, in the Lo Shu order unless another layout is given. */
export const countCells = (counts, {layout = GRID, empty = '·'} = {}) => layout.map(number => ({number, text: counts[number] ? String(number).repeat(counts[number]) : empty, note: NUMBERS[number].planet}));
/** A grid that shows only the marked numbers. marks: number → what marks it, e.g. {2: ['Year 2027']}. */
export const markCells = marks => GRID.map(number => ({number, text: marks[number] ? String(number) : '', note: (marks[number] || []).join(', '), marked: Boolean(marks[number])}));

/** Two number grids side by side: [title, cells]. A cell with "·" is a missing number; an empty one is left blank. */
export function Grids({grids}) {
  return <LocalizedContent><div className="fr-grid-pair">{grids.map(([title, cells], i) => <div key={i}><h3>{title}</h3><div className="fr-grid">{cells.map(c => <span key={c.number} className={c.marked ? 'is-marked' : undefined}>{c.text}<small>{c.note}</small></span>)}</div></div>)}</div></LocalizedContent>;
}

const digits = (chart, from) => chart.sources.filter(s => s.from === from).map(s => s.n).join(' · ');
/** A person's own Lo Shu grid beside a second one, what was placed in it, and which numbers are missing. */
export function LoShuGrid({chart, second}) {
  const rows = [['The digits of your date of birth, without zeros.', digits(chart, 'date')], ['Your Bhagyank, the total of the whole date.', digits(chart, 'bhagyank')], ['Your Mulank, because your birth day has two digits.', digits(chart, 'mulank')], ['Your Kua number.', digits(chart, 'kua')]].filter(([, value]) => value);
  return <LocalizedContent><>
    <p>The Lo Shu grid is the map of your birth date. Each number has one fixed place, a planet and a direction. A number that is present works for you without effort; a number that is missing has to be built by practice.</p>
    <Grids grids={[['Your Lo Shu grid', countCells(chart.counts)], second]}/>
    <Facts rows={[['Numbers you have', list(chart.present)], ['Numbers that are missing', list(chart.missing)]]}/>
    <Calc title="What goes into your grid" rows={rows}/>
  </></LocalizedContent>;
}

/** Every number of the grid, present or missing, with its meaning. `also` adds a column: [heading, number → text]. */
export function NumberReadings({chart, also}) {
  return <LocalizedContent><table><thead><tr><th>Number</th><th>In your grid</th><th>What it says about you</th>{also && <th>{also[0]}</th>}</tr></thead><tbody>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
    const count = chart.counts[n];
    return <tr key={n}><th scope="row">{`${n} · ${NUMBERS[n].planet}`}</th><td>{count ? `${count} ×` : 'Missing'}</td><td>{count ? REPEATS[n][Math.min(count, 4) - 1] : MISSING[n]}</td>{also && <td>{also[1](n)}</td>}</tr>;
  })}</tbody></table></LocalizedContent>;
}

/** The planes and yogs of the grid. reading: plane → its text. */
export function PlaneReadings({chart, reading = p => p.status === 'full' ? p.full : p.status === 'none' ? p.none : 'Partly active; use the missing-number practices to build balance.'}) {
  return <LocalizedContent><table><thead><tr><th>Plane</th><th>Numbers</th><th>Present</th><th>Reading</th></tr></thead><tbody>{chart.planes.map(p => <tr key={p.key}><th scope="row">{p.name}</th><td>{p.digits.join(', ')}</td><td>{p.have}/3</td><td>{reading(p)}</td></tr>)}</tbody></table></LocalizedContent>;
}
