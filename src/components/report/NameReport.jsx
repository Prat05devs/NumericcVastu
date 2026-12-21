import {MISSING, NUMBERS} from '../../lib/numerology';
import {WORK_THEMES} from '../../lib/fullReport';
import {ISSUES, NAME_READINGS, NAME_VERDICTS} from '../../data/reportReadings';
import {NAME_LOVE_CONTEXT} from '../../data/reportGuidance';
import {Calc, Closing, CoreRemedy, Facts, Next, RELATION, RemedyCase, RemedyKit} from './parts';

const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const CORE = {mulank: 'Mulank', bhagyank: 'Bhagyank'};
const LAYER = {nameFull: 'Full name', nameFirst: 'First name'};

export const NAME_PARTS = [
  {title: 'Your name', chapters: [1, 2, 3, 4]},
  {title: 'Problems and remedies', chapters: [5, 6, 7]},
  {title: 'Using your name', chapters: [8]},
];
/** Name numerology: Chaldean name number beside Mulank and Bhagyank, what clashes, and how to remedy it. */
export const NAME_CHAPTERS = [
  ['Your name at a glance', r => <>
    <Facts rows={[['Full name number', `${r.names.total} / ${r.names.number}`], ['First name number', `${r.names.first.total} / ${r.names.first.number}`], ['Mulank', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)]]}/>
    <h3>{NAME_VERDICTS[r.current.status][0]}</h3><p>{NAME_VERDICTS[r.current.status][1]}</p>
    <p>{r.issues.length ? 'Your name has points that need a remedy. Chapter 5 explains each one and how to correct it.' : 'Your name does not clash with your birth numbers. Chapter 5 gives the remedies that strengthen your chart further.'}</p>
  </>],
  ['How your name is calculated', r => <>
    <p>The Chaldean method gives every English letter a value from 1 to 8. The values are added, and the total is reduced to one digit. Spaces, hyphens and dots are not counted.</p>
    <table><thead><tr><th>Name part</th><th>Letter values</th><th>Total</th><th>Number</th></tr></thead><tbody>{r.names.words.map((word, i) => <tr key={i}><td translate="no">{word.word}</td><td translate="no">{word.letters.map(l => `${l.letter}=${l.value}`).join(' + ')}</td><td>{word.total}</td><td>{word.number}</td></tr>)}</tbody></table>
    <Calc title="Your full name number" rows={[['The totals of all the name parts are added and reduced.', `${r.names.words.map(w => w.total).join(' + ')} = ${r.names.total} → ${r.names.number}`]]}/>
    <h3>The letter table</h3>
    <table><thead><tr><th>Value</th><th>Letters</th></tr></thead><tbody>{Object.entries(r.letters).map(([value, letters]) => <tr key={value}><td>{value}</td><td translate="no">{letters.join(', ')}</td></tr>)}</tbody></table>
  </>],
  ['What your name says about you', r => <>
    <h3>{`First name number ${r.names.first.number}`}</h3><p>{NAME_READINGS[r.names.first.number].first}</p>
    <h3>{`Full name number ${r.names.number}`}</h3><p>{NAME_READINGS[r.names.number].full}</p>
    <h4>Its strengths</h4><p>{NUMBERS[r.names.number].strengths}</p><h4>Its weak side</h4><p>{NUMBERS[r.names.number].watch}</p>
    <h3>Your name at work</h3><p>{WORK_THEMES[r.names.number][0]}</p><ul>{r.profile.careers.map(c => <li key={c}>{c}</li>)}</ul>
    <h3>Your name with money</h3><ul>{r.profile.money.map(m => <li key={m}>{m}</li>)}</ul>
    <h3>Your name in relationships</h3><p>{NAME_LOVE_CONTEXT[r.names.number]}</p>
  </>],
  ['Your name with your birth numbers', r => <>
    <table><thead><tr><th>Name layer</th><th>Number</th><th>With Mulank</th><th>With Bhagyank</th><th>Together</th></tr></thead><tbody>{[['First name', r.current.first], ['Full name', r.current]].map(([label, n]) => <tr key={label}><th scope="row">{label}</th><td>{n.number}</td><td>{RELATION[n.mulank]}</td><td>{RELATION[n.bhagyank]}</td><td>{RELATION[n.status]}</td></tr>)}</tbody></table>
    <p>The last column reads Mulank and Bhagyank together. If a number is an enemy of either one, it is treated as an enemy for you.</p>
    {r.missingInGrid && <><h3>Your name and your missing numbers</h3><p>Your name carries a number that is missing in your birth grid. It reminds you of that quality, but it does not fill the gap. The remedy for the missing number is still needed.</p></>}
  </>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    {r.issues.map(i => <RemedyCase key={i.layer + i.core} title={`${LAYER[i.layer]} ${i.number} with ${CORE[i.core]} ${i.coreNumber}`} problem={ISSUES[i.layer][i.result]} steps={ISSUES[i.layer].steps}/>)}
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={MISSING[m.number]} set={m.set}/>)}
  </>],
  ['Your remedy kit', (r, {currency}) => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name} currency={currency}/>],
  ['Correcting your spelling', (r, {currency}) => <>
    <p>A spelling is corrected so that the total becomes friendly to both your Mulank and your Bhagyank. These are the name numbers as your chart sees them.</p>
    <table><thead><tr><th>Name number</th><th>In your chart</th><th>What it supports</th></tr></thead><tbody>{r.numbers.map(n => <tr key={n.number}><th scope="row">{planetOf(n.number)}</th><td>{RELATION[n.status]}</td><td>{WORK_THEMES[n.number][0]}</td></tr>)}</tbody></table>
    <h3>What one extra letter would do</h3><p>This shows how your full name total moves when one letter is added. It is a calculation, not a suggested spelling.</p>
    <table><thead><tr><th>Letters</th><th>New total</th><th>New number</th><th>In your chart</th></tr></thead><tbody>{r.additions.map(a => <tr key={a.value}><td translate="no">{a.letters.join(', ')}</td><td>{a.total}</td><td>{a.number}</td><td>{RELATION[a.status]}</td></tr>)}</tbody></table>
    {!!r.alternatives.length && <><h3>The spellings you asked about</h3><table><thead><tr><th>Spelling</th><th>Total</th><th>Number</th><th>First name</th><th>In your chart</th></tr></thead><tbody>{r.alternatives.map(a => <tr key={a.name}><th scope="row" translate="no">{a.name}</th><td>{a.total}</td><td>{a.number}</td><td>{RELATION[a.first.status]}</td><td>{RELATION[a.status]}</td></tr>)}</tbody></table></>}
    <Next id="consult-name" currency={currency}>The right spelling has to suit your whole chart, still sound like your name and work on your documents. Adarshh prepares the options, checks each one and tells you how and when to begin using it.</Next>
  </>],
  ['Using your name and next steps', (r, {currency}) => <>
    <ul><li>Use the same spelling on identity papers, bank accounts, email, social profiles and visiting cards.</li><li>Sign with the name you want to be known by, clearly and without cutting through the letters.</li><li>If you change a spelling, begin with your signature and profiles. Take advice before you change legal documents.</li><li>Say your full name when you introduce yourself.</li></ul>
    <Closing id="consult-signature" currency={currency}>Your signature carries your name every day. Adarshh checks whether it supports your name number and shows you what to adjust.</Closing>
  </>],
];
