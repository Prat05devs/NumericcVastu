import {MISSING, NUMBERS} from '../../lib/numerology';
import {WORK_THEMES} from '../../lib/fullReport';
import {ISSUES, PHONE_READINGS, PHONE_VERDICTS} from '../../data/reportReadings';
import {Calc, Closing, CoreRemedy, Facts, Next, RELATION, RemedyCase, RemedyKit} from './parts';

const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const CORE = {mulank: 'Mulank', bhagyank: 'Bhagyank', name: 'Name number'};
const totals = [['friend', 'Friendly'], ['neutral', 'Neutral'], ['shortTerm', 'Short-term only'], ['enemy', 'Enemy']];

export const MOBILE_PARTS = [
  {title: 'Your number', chapters: [1, 2, 3, 4]},
  {title: 'Problems and remedies', chapters: [5, 6]},
  {title: 'Choosing and changing', chapters: [7, 8]},
];
/** Mobile numerology: the phone total beside Mulank, Bhagyank and name number, what clashes, and how to remedy it. */
export const MOBILE_CHAPTERS = [
  ['Your mobile number at a glance', r => <>
    <Facts rows={[['Mobile number', r.mobile.digits], ['Its total', `${r.mobile.total} / ${r.mobile.number}`], ['Ruled by', NUMBERS[r.mobile.number].planet], ['Mulank', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)], ['Name number', planetOf(r.names.number)]]}/>
    <h3>{PHONE_VERDICTS[r.mobile.status][0]}</h3><p>{PHONE_VERDICTS[r.mobile.status][1]}</p>
    <p>{r.issues.length ? 'Your number has points that need a remedy. Chapter 5 explains each one and how to correct it.' : 'Your number does not clash with your chart. Chapter 5 gives the remedies that strengthen your chart further.'}</p>
  </>],
  ['How your number is calculated', r => <>
    <p>All the digits of the mobile number are added and reduced to one digit. The country code is not counted, because everyone in the country shares it.</p>
    <Calc title="Your mobile total" rows={[['Every digit is added, then the total is reduced.', `${r.mobile.values.join(' + ')} = ${r.mobile.total} → ${r.mobile.number}`]]}/>
    <p>The total is then compared with your Mulank, your Bhagyank and your name number. The number is good or bad only in relation to you: the same number can suit another person.</p>
  </>],
  ['What your number brings', r => {const p = PHONE_READINGS[r.mobile.number]; return <>
    <h3>{`Mobile number total ${r.mobile.number}`}</h3><p>{p.energy}</p>
    <h3>Best use</h3><p>{p.use}</p><h3>What to be careful about</h3><p>{p.care}</p>
    <h3>At work</h3><p>{WORK_THEMES[r.mobile.number][0]}</p>
    <h3>With money</h3><p>{r.profile.money[0]}</p>
    <h3>In conversation</h3><p>{r.profile.relationship.communication}</p>
  </>;}],
  ['Your number with your chart', r => <>
    <table><thead><tr><th>Compared with</th><th>Your number</th><th>Mobile total</th><th>Result</th></tr></thead><tbody>{[['Mulank', r.chart.mulank, r.mobile.mulank], ['Bhagyank', r.chart.bhagyank, r.mobile.bhagyank], ['Name number', r.names.number, r.mobile.withName]].map(([label, n, result]) => <tr key={label}><th scope="row">{label}</th><td>{n}</td><td>{r.mobile.number}</td><td>{RELATION[result]}</td></tr>)}</tbody></table>
    <p>Mulank affects daily calls, Bhagyank affects long-term matters, and the name number affects how people receive you. Mulank and Bhagyank decide the final result.</p>
  </>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    {r.issues.map(i => <RemedyCase key={i.layer + i.core} title={`Mobile total ${i.number} with ${CORE[i.core]} ${i.coreNumber}`} problem={ISSUES[i.layer][i.result]} steps={ISSUES[i.layer].steps}/>)}
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={MISSING[m.number]} set={m.set}/>)}
  </>],
  ['Your remedy kit', (r, {currency}) => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name} currency={currency}/>],
  ['Choosing a better number', (r, {currency}) => <>
    <p>Add the digits of any number you are offered and reduce the total to one digit. Then find it here.</p>
    <table><thead><tr><th>In your chart</th><th>Totals</th></tr></thead><tbody>{totals.map(([kind, label]) => [label, r.numbers.filter(n => n.status === kind).map(n => n.number)]).filter(([, n]) => n.length).map(([label, n]) => <tr key={label}><th scope="row">{label}</th><td>{n.join(', ')}</td></tr>)}</tbody></table>
    <h3>Which friendly total for which purpose</h3>
    {r.numbers.some(n => n.status === 'friend') ? <table><thead><tr><th>Total</th><th>Best use</th></tr></thead><tbody>{r.numbers.filter(n => n.status === 'friend').map(n => <tr key={n.number}><th scope="row">{planetOf(n.number)}</th><td>{PHONE_READINGS[n.number].use}</td></tr>)}</tbody></table> : <p>No total is friendly to both of your core numbers, so a neutral total is your best choice.</p>}
    {!!r.alternatives.length && <><h3>The numbers you asked about</h3><table><thead><tr><th>Mobile number</th><th>Total</th><th>With Mulank</th><th>With Bhagyank</th><th>Together</th></tr></thead><tbody>{r.alternatives.map(a => <tr key={a.digits}><th scope="row" translate="no">{a.digits}</th><td>{a.total} / {a.number}</td><td>{RELATION[a.mulank]}</td><td>{RELATION[a.bhagyank]}</td><td>{RELATION[a.status]}</td></tr>)}</tbody></table></>}
    <Next id="consult-mobile" currency={currency}>Before you buy a new SIM, send Adarshh the numbers you are offered. Each one is checked against your full chart and the work you will use it for.</Next>
  </>],
  ['Changing your number and next steps', (r, {currency}) => <>
    <p>If you decide to change your number, do it in this order so that nothing is lost:</p>
    <ol><li>Buy the new number and keep the old SIM active for at least three months.</li><li>Update your bank, Aadhaar, PAN and UPI first, because they send one-time passwords.</li><li>Use the change-number option in WhatsApp to move your chats.</li><li>Tell family, clients and your office, and update your visiting card and profiles.</li></ol>
    <p>Keep up your birth-number remedy during the change. A better number supports you; it does not replace the remedy.</p>
    <Closing id="consult-name" currency={currency}>A phone number works together with the name people save it under. If your name number needs attention too, Adarshh checks both before you change either one.</Closing>
  </>],
];
