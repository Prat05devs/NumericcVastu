import {MISSING, NUMBERS} from '../../lib/numerology';
import {COUPLE_ISSUES, COUPLE_LAYERS, COUPLE_OVERALL, COUPLE_QUESTIONS, COUPLE_REPEATED, COUPLE_RESULTS, COUPLE_SHORT} from '../../data/reportReadings';
import {Closing, CoreRemedy, Facts, formatDay, list, RemedyCase, RemedyKit} from './parts';

const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const Name = ({person}) => <span translate="no">{person.names.name}</span>;

export const COMPATIBILITY_PARTS = [
  {title: 'Your match', chapters: [1, 2, 3, 4]},
  {title: 'Problems and remedies', chapters: [5, 6]},
  {title: 'Your life together', chapters: [7, 8, 9]},
];
/** Marriage compatibility: two charts side by side, where they clash, and what mends it. */
export const COMPATIBILITY_CHAPTERS = [
  ['Your match at a glance', (r, {locale}) => <>
    <h3>{COUPLE_OVERALL[r.overall][0]}</h3><p>{COUPLE_OVERALL[r.overall][1]}</p>
    <Facts rows={[['Supportive comparisons', `${r.supportive} / ${r.layers.length}`], ['Friendly numbers you share', list(r.sharedFriendly)]]}/>
    <table><thead><tr><th>Details</th>{r.people.map((p, i) => <th key={i} translate="no">{p.names.name}</th>)}</tr></thead><tbody>
      <tr><th scope="row">Date of birth</th>{r.people.map((p, i) => <td key={i} translate="no">{formatDay(p.dob, locale)}</td>)}</tr>
      <tr><th scope="row">Mulank</th>{r.people.map((p, i) => <td key={i}>{planetOf(p.chart.mulank)}</td>)}</tr>
      <tr><th scope="row">Bhagyank</th>{r.people.map((p, i) => <td key={i}>{planetOf(p.chart.bhagyank)}</td>)}</tr>
      <tr><th scope="row">Name number</th>{r.people.map((p, i) => <td key={i}>{planetOf(p.names.number)}</td>)}</tr>
      <tr><th scope="row">Kua</th>{r.people.map((p, i) => <td key={i}>{p.chart.kua || 'Not included'}</td>)}</tr>
    </tbody></table>
    <p>In this report, the first person is the one named first in the table.</p>
    <p className="fr-note">Numbers show tendencies, not destiny. No report should be the only reason to accept or refuse a marriage.</p>
  </>],
  ['How your numbers match', r => <>
    <p>Each comparison uses the friend, neutral and enemy chart in both directions. The first two matter most: they decide the overall result.</p>
    <table><thead><tr><th>Comparison</th><th>Numbers</th><th>Result</th><th>What it means</th></tr></thead><tbody>{r.layers.map(l => <tr key={l.key}><th scope="row">{COUPLE_LAYERS[l.key][0]}</th><td>{l.one} – {l.two}</td><td>{COUPLE_RESULTS[l.result][0]}</td><td><b>{COUPLE_LAYERS[l.key][1]}</b><br/>{COUPLE_RESULTS[l.result][1]}</td></tr>)}</tbody></table>
  </>],
  ['Your two natures', r => <>{r.people.map((p, i) => <section className="fr-missing" key={i}>
    <h3><Name person={p}/></h3><p className="fr-label">{`Mulank ${p.chart.mulank}`}</p>
    <h4>What they need in marriage</h4><p>{p.relationship.needs}</p>
    <h4>What they bring</h4><p>{p.relationship.strength}</p>
    <h4>How they communicate</h4><p>{p.relationship.communication}</p>
    <h4>The long-term possibility</h4><p>{p.potential}</p>
  </section>)}</>],
  ['Your grids side by side', r => <>
    <div className="fr-grid-pair">{r.grids.map((grid, i) => <div key={i}><h3 translate="no">{r.people[i].names.name}</h3><div className="fr-grid">{grid.layout.map(n => <span key={n}>{grid.counts[n] ? String(n).repeat(grid.counts[n]) : '·'}<small>{NUMBERS[n].planet}</small></span>)}</div></div>)}</div>
    <p>These are your Lo Shu grids. A number that one of you lacks and the other has is a place where you can support each other.</p>
    <table><thead><tr><th>In your grids</th><th>Numbers</th></tr></thead><tbody>
      <tr><th scope="row">Missing in the first, present in the second</th><td>{list(r.fills.fromSecond)}</td></tr>
      <tr><th scope="row">Missing in the second, present in the first</th><td>{list(r.fills.fromFirst)}</td></tr>
      <tr><th scope="row">Missing in both</th><td>{list(r.fills.both)}</td></tr></tbody></table>
    {!!r.fills.both.length && <p>Numbers missing in both charts need a remedy done together, because neither of you brings that quality easily. They are in the next chapter.</p>}
  </>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your two charts. Its remedy follows straight away. Do the remedies together where you can.</p>
    {r.difficult.map(l => <RemedyCase key={l.key} title={`${COUPLE_LAYERS[l.key][0]}: ${l.one} – ${l.two}`} problem={[COUPLE_ISSUES[l.key][0], ...(l.result === 'double' ? [COUPLE_REPEATED] : l.result === 'shortTerm' ? [COUPLE_SHORT] : [])]} steps={COUPLE_ISSUES[l.key][1]}/>)}
    {!r.difficult.length && <p>None of the five comparisons is difficult. The remedies below strengthen each of you and the bond.</p>}
    {r.people.map((p, i) => <CoreRemedy key={i} set={p.core} title={`${i ? 'Second' : 'First'} person: strengthen birth number ${p.core.number} · ${p.core.planet}`}/>)}
    {r.shared.map(set => <RemedyCase key={set.number} title={`Missing in both charts: ${set.number} · ${set.planet}`} problem={MISSING[set.number]} set={set}/>)}
  </>],
  ['Your remedy kit as a couple', r => <>
    <h3>Colours that suit you both</h3>
    <p>{r.colours.length ? 'These are the colours of the numbers friendly to both of you. Use them in your bedroom, your clothes for important days and your gifts to each other.' : 'Your charts have no friendly number in common, so choose soft, light colours at home and let each person keep their own.'}</p>
    {!!r.colours.length && <Facts rows={[['Shared colours', r.colours.join(', ')], ['Friendly numbers you share', list(r.sharedFriendly)]]}/>}
    <RemedyKit kit={r.kit} person={r.people.map(p => p.names.name).join(' & ')}/>
  </>],
  ['Living together well', r => <>{r.people.map((p, i) => <section className="fr-missing" key={i}>
    <h3><Name person={p}/></h3>
    <h4>What causes friction</h4><p>{p.relationship.friction}</p>
    <h4>How to make peace with them</h4><p>{p.relationship.repair}</p>
    <h4>Money habits to respect</h4><p>{p.money[0]}</p>
    <h4>A weekly ritual</h4><p>{p.relationship.ritual}</p>
  </section>)}</>],
  ['The years ahead of you', r => <>
    <h3>Personal years, side by side</h3>
    <table><thead><tr><th>Year</th>{r.people.map((p, i) => <th key={i} translate="no">{p.names.name}</th>)}<th>Together</th></tr></thead><tbody>{r.years.map(y => <tr key={y.year}><th scope="row">{y.year}</th>{y.numbers.map((n, i) => <td key={i}>{n} · {y.headings[i]}</td>)}<td>{COUPLE_RESULTS[y.relation][0]}</td></tr>)}</tbody></table>
    <p>In personal years 2 and 6, partnership, commitment and home come to the front. In a year marked as needing care, take large decisions slowly and together.</p>
    <h3>Your Maha Dasha now</h3>
    {r.people.map((p, i) => <div className="fr-period" key={i}><h4><Name person={p}/></h4><p className="fr-label">{planetOf(p.period.n)}</p><p>{p.period.theme}</p><p>{p.period.love}</p></div>)}
  </>],
  ['Questions to settle and next steps', (r, {currency}) => <>
    <p>{r.stage === 'married' ? 'Take one question a week. Listen to the full answer before you reply.' : 'Talk about these before you fix a date. Clear answers matter more than perfect numbers.'}</p>
    <ol>{COUPLE_QUESTIONS[r.stage].map(q => <li key={q}>{q}</li>)}</ol>
    <Closing id="consult-relationship" currency={currency} gives="Both charts compared on every layer, what supports you and what needs care, the remedies for each of you, five years side by side and the questions to settle together.">This report compares your numbers. In a compatibility session, Adarshh looks at both charts with your real situation, answers your questions and sets remedies for each of you.</Closing>
  </>],
];
