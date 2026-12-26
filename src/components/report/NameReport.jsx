import {MISSING, NUMBERS} from '../../lib/numerology';
import {WORK_THEMES} from '../../lib/fullReport';
import {FIRST_NAME_POINTS, ISSUES, NAME_ALIGNED, NAME_ALIGNMENT, NAME_LAYERS, NAME_READINGS, SOUL_POINTS} from '../../data/reportReadings';
import {NAME_LOVE_CONTEXT} from '../../data/reportGuidance';
import LocalizedContent from '../../i18n/LocalizedContent';
import {LoShuGrid, markCells, NumberReadings, PlaneReadings} from './LoShuGrid';
import {Calc, Closing, CoreRemedy, Facts, list, RELATION, RemedyCase, RemedyKit} from './parts';
import {PiecesChapter} from './ShopPieces';

const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const CORE = {mulank: 'Mulank', bhagyank: 'Bhagyank'};

/** One name layer beside Mulank and Bhagyank: the result for each, what it means, and the verdict. */
function Alignment({layer, reading}) {
  const [heading, text] = NAME_ALIGNED[layer][reading.status];
  return <LocalizedContent>
    <table><thead><tr><th>Compared with</th><th>Result</th><th>What it means for you</th></tr></thead><tbody>{['mulank', 'bhagyank'].map(core => <tr key={core}><th scope="row">{`${CORE[core]} ${planetOf(reading.cores[core])}`}</th><td>{RELATION[reading[core]]}</td><td>{NAME_ALIGNMENT[layer][core][reading[core]]}</td></tr>)}</tbody></table>
    <h4>{heading}</h4><p>{text}</p>
  </LocalizedContent>;
}
/** Labelled points, one heading and line each. Components own their translation boundary (LocalizedContent). */
const Points = ({labels, values}) => <LocalizedContent>{Object.entries(labels).map(([key, label]) => <div key={key}><h4>{label}</h4><p>{values[key]}</p></div>)}</LocalizedContent>;

export const NAME_PARTS = [
  {title: 'Your name', chapters: [1, 2, 3, 4, 5, 6]},
  {title: 'Problems and remedies', chapters: [7, 8, 9, 10]},
  {title: 'Using your name', chapters: [11]},
];
/** Name numerology: first name, full name and soul energy number beside Mulank and Bhagyank, what clashes, and how to remedy it. */
export const NAME_CHAPTERS = [
  ['Your name at a glance', r => <>
    <Facts rows={[['First name number', `${r.names.first.total} / ${r.names.first.number}`], ['Full name number', `${r.names.total} / ${r.names.number}`], ...(r.soul ? [['Soul energy number', `${r.soul.total} / ${r.soul.number}`]] : []), ['Mulank', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)]]}/>
    <h3>Is your name aligned with your date of birth?</h3>
    <table><thead><tr><th>Name layer</th><th>Number</th><th>With Mulank</th><th>With Bhagyank</th><th>Together</th></tr></thead><tbody>{[['nameFirst', r.current.first], ['nameFull', r.current], ['soul', r.current.soul]].filter(([, n]) => n).map(([layer, n]) => <tr key={layer}><th scope="row">{NAME_LAYERS[layer].label}</th><td>{n.number}</td><td>{RELATION[n.mulank]}</td><td>{RELATION[n.bhagyank]}</td><td>{RELATION[n.status]}</td></tr>)}</tbody></table>
    <p>The last column reads Mulank and Bhagyank together. If a number is an enemy of either one, it is treated as an enemy for you. Chapters 4, 5 and 6 explain each layer and why it gets its result.</p>
    <p>{r.issues.length ? 'Your name has points that need a remedy. Chapter 7 explains each one and how to correct it.' : 'Your name does not clash with your birth numbers. Chapter 7 gives the remedies that strengthen your chart further.'}</p>
  </>],
  ['Your Lo Shu grid', r => {
    const names = [['First name', r.names.first.number], ['Full name', r.names.number], ...(r.soul ? [['Soul energy', r.soul.number]] : [])];
    const marks = names.reduce((all, [label, n]) => ({...all, [n]: [...(all[n] || []), label]}), {});
    return <>
      <LoShuGrid chart={r.chart} second={['Your name on the grid', markCells(marks)]}/>
      <p>The second grid shows where the numbers of your name fall. A name number keeps that quality in people’s minds each time they call you. It supports your birth grid, but it does not fill an empty place in it.</p>
      <Facts rows={[['Missing numbers your name carries', list(r.chart.missing.filter(n => marks[n]))], ['Missing numbers it does not carry', list(r.chart.missing.filter(n => !marks[n]))]]}/>
      <h3>All nine numbers in your grid</h3><NumberReadings chart={r.chart}/>
      <h3>Your planes and yogs</h3><PlaneReadings chart={r.chart}/>
    </>;
  }],
  ['How your name is calculated', r => <>
    <p>The Chaldean method gives every English letter a value from 1 to 8. The values are added, and the total is reduced to one digit. Spaces, hyphens and dots are not counted.</p>
    <table><thead><tr><th>Name part</th><th>Letter values</th><th>Total</th><th>Number</th></tr></thead><tbody>{r.names.words.map((word, i) => <tr key={i}><td translate="no">{word.word}</td><td translate="no">{word.letters.map(l => `${l.letter}=${l.value}`).join(' + ')}</td><td>{word.total}</td><td>{word.number}</td></tr>)}</tbody></table>
    <Calc title="Your first name number" rows={[['The first word of your name on its own.', `${r.names.first.total} → ${r.names.first.number}`]]}/>
    <Calc title="Your full name number" rows={[['The totals of all the name parts are added and reduced.', `${r.names.words.map(w => w.total).join(' + ')} = ${r.names.total} → ${r.names.number}`]]}/>
    {r.soul && <Calc title="Your soul energy number" rows={[['Only the vowels of your full name (A, E, I, O, U) are added, with the same letter values.', `${r.soul.letters.map(l => `${l.letter}=${l.value}`).join(' + ')} = ${r.soul.total} → ${r.soul.number}`]]}/>}
    <h3>The letter table</h3>
    <table><thead><tr><th>Value</th><th>Letters</th></tr></thead><tbody>{Object.entries(r.letters).map(([value, letters]) => <tr key={value}><td>{value}</td><td translate="no">{letters.join(', ')}</td></tr>)}</tbody></table>
  </>],
  ['Your first name', r => <>
    <p>{NAME_LAYERS.nameFirst.intro}</p>
    <h3>{`First name number ${planetOf(r.names.first.number)}`}</h3>
    <Points labels={FIRST_NAME_POINTS} values={NAME_READINGS[r.names.first.number].first}/>
    <h3>Is your first name aligned with your date of birth?</h3>
    <Alignment layer="nameFirst" reading={r.current.first}/>
  </>],
  ['Your full name', r => <>
    <p>{NAME_LAYERS.nameFull.intro}</p>
    <h3>{`Full name number ${planetOf(r.names.number)}`}</h3><p>{NAME_READINGS[r.names.number].full}</p>
    <h4>Its strengths</h4><p>{NUMBERS[r.names.number].strengths}</p><h4>Its weak side</h4><p>{NUMBERS[r.names.number].watch}</p>
    <h3>Is your full name aligned with your date of birth?</h3>
    <Alignment layer="nameFull" reading={r.current}/>
    {r.missingInGrid && <><h3>Your name and your missing numbers</h3><p>Your name carries a number that is missing in your birth grid. It reminds you of that quality, but it does not fill the gap. The remedy for the missing number is still needed.</p></>}
    <h3>Your name at work</h3><p>{WORK_THEMES[r.names.number][0]}</p><ul>{r.profile.careers.map(c => <li key={c}>{c}</li>)}</ul>
    <h3>Your name with money</h3><ul>{r.profile.money.map(m => <li key={m}>{m}</li>)}</ul>
    <h3>Your name in relationships</h3><p>{NAME_LOVE_CONTEXT[r.names.number]}</p>
  </>],
  ['Your soul energy number', r => r.soul ? <>
    <p>{NAME_LAYERS.soul.intro}</p>
    <h3>{`Soul energy number ${planetOf(r.soul.number)}`}</h3>
    <Points labels={SOUL_POINTS} values={NAME_READINGS[r.soul.number].soul}/>
    <h3>Is your soul energy aligned with your date of birth?</h3>
    <Alignment layer="soul" reading={r.current.soul}/>
  </> : <p>Your name as written has no vowel (A, E, I, O, U), so the soul energy number cannot be worked out from it.</p>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    {r.issues.map(i => <RemedyCase key={i.layer + i.core} title={`${NAME_LAYERS[i.layer].label} ${i.number} with ${CORE[i.core]} ${i.coreNumber}`} problem={ISSUES[i.layer][i.result]} steps={ISSUES[i.layer].steps}/>)}
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={MISSING[m.number]} set={m.set}/>)}
  </>],
  ['Your remedy kit', r => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name}/>],
  ['Your pieces from our crystal shop', r => <PiecesChapter report={r}/>],
  ['Correcting your spelling', r => <>
    <p>A spelling is corrected so that the total becomes friendly to both your Mulank and your Bhagyank. These are the name numbers as your chart sees them.</p>
    <table><thead><tr><th>Name number</th><th>In your chart</th><th>What it supports</th></tr></thead><tbody>{r.numbers.map(n => <tr key={n.number}><th scope="row">{planetOf(n.number)}</th><td>{RELATION[n.status]}</td><td>{WORK_THEMES[n.number][0]}</td></tr>)}</tbody></table>
    <h3>What one extra letter would do</h3><p>This shows how your full name total moves when one letter is added. It is a calculation, not a suggested spelling. A vowel also changes your soul energy number.</p>
    <table><thead><tr><th>Letters</th><th>New total</th><th>New number</th><th>In your chart</th></tr></thead><tbody>{r.additions.map(a => <tr key={a.value}><td translate="no">{a.letters.join(', ')}</td><td>{a.total}</td><td>{a.number}</td><td>{RELATION[a.status]}</td></tr>)}</tbody></table>
    {!!r.alternatives.length && <><h3>The spellings you asked about</h3><table><thead><tr><th>Spelling</th><th>Total</th><th>First name</th><th>Full name</th><th>Soul energy</th></tr></thead><tbody>{r.alternatives.map(a => <tr key={a.name}><th scope="row" translate="no">{a.name}</th><td>{a.total} / {a.number}</td><td>{`${a.first.number} · ${RELATION[a.first.status]}`}</td><td>{RELATION[a.status]}</td><td>{a.soul ? `${a.soul.number} · ${RELATION[a.soul.status]}` : '–'}</td></tr>)}</tbody></table></>}
  </>],
  ['Using your name and next steps', (r, {currency}) => <>
    <ul><li>Use the same spelling on identity papers, bank accounts, email, social profiles and visiting cards.</li><li>Sign with the name you want to be known by, clearly and without cutting through the letters.</li><li>If you change a spelling, begin with your signature and profiles. Take advice before you change legal documents.</li><li>Say your full name when you introduce yourself.</li></ul>
    <Closing id="consult-name" currency={currency} gives="Your first name, full name and soul energy number, whether each is aligned with your date of birth and why, the remedy for every point that needs one, and how a spelling change would move your numbers.">Choosing a new spelling is a separate piece of work: it has to suit your whole chart, still sound like your name and work on your documents and signature. Adarshh prepares the options with you and checks each one.</Closing>
  </>],
];
