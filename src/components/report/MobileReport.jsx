import {MISSING, NUMBERS} from '../../lib/numerology';
import {PHONE_READINGS} from '../../data/reportReadings';
import {AVOIDED_PAIR, KING_LABELS, MOBILE_VERDICTS, PAIR_LABELS, PHONE_AFFIRMATIONS, PREFERRED_TOTALS, TOTAL_ISSUES} from '../../data/mobileMethod';
import {countCells, LoShuGrid, NumberReadings, PlaneReadings} from './LoShuGrid';
import {Calc, Closing, CoreRemedy, Facts, list, RemedyCase, RemedyKit} from './parts';
import {PiecesChapter} from './ShopPieces';

const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const CHOICE = ['First choice', 'Second choice', 'Third choice', 'Fourth choice'];
const choiceOf = m => CHOICE[m.rank] || (m.preferred ? 'Preferred total' : 'Not a preferred total');
const pairLabel = p => p.very ? PAIR_LABELS.very : (p.avoid && AVOIDED_PAIR[p.kind]) || PAIR_LABELS[p.kind];
const readings = p => [p.effect, ...p.conditions];

export const MOBILE_PARTS = [
  {title: 'Your number', chapters: [1, 2, 3, 4, 5]},
  {title: 'Problems and remedies', chapters: [6, 7, 8]},
  {title: 'Choosing and changing', chapters: [9, 10]},
];
/** Mobile numerology: the total for the chart, every digit pair, what goes wrong and how to remedy it, and how to choose a number. */
export const MOBILE_CHAPTERS = [
  ['Your mobile number at a glance', r => <>
    <Facts rows={[['Mobile number', r.mobile.digits], ['Its total', `${r.mobile.total} / ${r.mobile.number}`], ['Mulank (King number)', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)], ['Total in your chart', KING_LABELS[r.mobile.result]], ['Benefic pairs', r.mobile.pairs.filter(p => p.kind === 'good').length], ['On the avoid list', list(r.mobile.marked)]]}/>
    <h3>{MOBILE_VERDICTS[r.mobile.verdict][0]}</h3><p>{MOBILE_VERDICTS[r.mobile.verdict][1]}</p>
    <p>Very few mobile numbers are completely free of the avoid list, so do not worry if yours has some of these digits. What matters is a lucky total and as few of them as possible.</p>
  </>],
  ['Your Lo Shu grid', r => <>
    <LoShuGrid chart={r.chart} second={['Your mobile number on the grid', countCells(r.phoneCounts, {empty: ''})]}/>
    <p>The second grid places the digits of your mobile number on the same map. A digit that you dial and give out every day repeats its energy around you. It supports your birth grid, but it does not fill an empty place in it.</p>
    <Facts rows={[['Missing numbers your mobile number carries', list(r.chart.missing.filter(n => r.phoneCounts[n]))], ['Missing numbers it does not carry', list(r.chart.missing.filter(n => !r.phoneCounts[n]))]]}/>
    <h3>All nine numbers in your grid</h3><NumberReadings chart={r.chart}/>
    <h3>Your planes and yogs</h3><PlaneReadings chart={r.chart}/>
  </>],
  ['How your number is read', r => <>
    <p>First, all the digits are added and reduced to one digit. The country code is not counted, because everyone in the country shares it.</p>
    <Calc title="Your mobile total" rows={[['Every digit is added, then the total is reduced.', `${r.mobile.values.join(' + ')} = ${r.mobile.total} → ${r.mobile.number}`]]}/>
    <p>The total is compared with your Mulank, also called the King number, and with your Bhagyank. It is lucky for you only when it is lucky for both. If either one treats it as an enemy, it is an enemy.</p>
    <Calc title="Your digit pairs" rows={[['Then every two neighbouring digits are read as a pair.', r.mobile.values.slice(1).map((d, i) => `${r.mobile.values[i]}${d}`).join(' · ')]]}/>
    <p>Each pair is benefic, neutral or malefic. Some pairs also depend on your birth date or name. A repeated digit has a strong effect only when it comes three or more times.</p>
  </>],
  ['Your total and your birth numbers', r => {const p = PHONE_READINGS[r.mobile.number], t = PREFERRED_TOTALS[r.mobile.number]; return <>
    <Facts rows={[[`Total ${r.mobile.number} for Mulank ${r.chart.mulank}`, KING_LABELS[r.mobile.mulank]], [`Total ${r.mobile.number} for Bhagyank ${r.chart.bhagyank}`, KING_LABELS[r.mobile.bhagyank]], ['Together', KING_LABELS[r.mobile.result]], ['Ruled by', NUMBERS[r.mobile.number].planet], [`Full total ${r.mobile.total}`, choiceOf(r.mobile)]]}/>
    <p>Mulank affects your daily calls. Bhagyank affects long-term matters.</p>
    <h3>{`Mobile number total ${r.mobile.number}`}</h3><p>{p.energy}</p>
    {t && <><h3>What this total is chosen for</h3><p>{t.purpose}</p></>}
    <h3>Best use</h3><p>{p.use}</p><h3>What to be careful about</h3><p>{p.care}</p>
  </>;}],
  ['The combinations in your number', r => <>
    <p>Benefic pairs help you. Neutral pairs bring mixed results. Malefic pairs need care, and their remedies are in chapter 6.</p>
    {r.mobile.pairs.length ? <table><thead><tr><th>Pair</th><th>Type</th><th>What it brings</th></tr></thead><tbody>{r.mobile.pairs.map(p => <tr key={p.pairs[0]}><th scope="row">{p.pairs.join(', ')}</th><td>{pairLabel(p)}</td><td>{p.effect}</td></tr>)}</tbody></table> : <p>Your number has no pair with a reading in this method.</p>}
    {r.mobile.digits.includes('0') && <p>A pair with a zero has no reading of its own in this method.</p>}
    <h3>Repeated digits</h3>
    {r.mobile.repeats.length ? <table><thead><tr><th>Digit</th><th>Times</th><th>Effect</th><th>What it brings</th></tr></thead><tbody>{r.mobile.repeats.map(d => <tr key={d.digit}><th scope="row">{d.digit}</th><td>{d.count}</td><td>{d.strong ? 'Strong' : 'Light'}</td><td>{d.effect}</td></tr>)}</tbody></table> : <p>No digit is repeated enough to have an effect.</p>}
  </>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    {r.issues.total && <RemedyCase title={`Mobile total ${r.mobile.number} in your chart: ${KING_LABELS[r.mobile.result]}`} problem={TOTAL_ISSUES[r.mobile.result]} steps={TOTAL_ISSUES.steps}/>}
    {[...r.issues.pairs].sort((a, b) => Boolean(b.very) - Boolean(a.very)).map(p => <RemedyCase key={p.pairs[0]} title={`Digit pair ${p.pairs.join(', ')}`} problem={readings(p)} steps={[p.care]}/>)}
    {r.issues.repeats.map(d => <RemedyCase key={d.digit} title={`Repeated digit ${d.digit}`} problem={readings(d)} steps={[d.care]}/>)}
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={MISSING[m.number]} set={m.set}/>)}
  </>],
  ['Your remedy kit', r => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name}/>],
  ['Your pieces from our crystal shop', r => <PiecesChapter report={r}/>],
  ['Choosing a better number', r => <>
    <h3>Step 1: choose the total</h3>
    <p>Add the digits of any number you are offered. These totals are lucky for both your Mulank and your Bhagyank, and preferred for a mobile number.</p>
    <table><thead><tr><th>Total</th><th>Best full total first</th><th>Choose it for</th></tr></thead><tbody>{r.choose.map(c => <tr key={c.number}><th scope="row">{c.number}</th><td>{c.order.join(' > ')}</td><td>{c.purpose}</td></tr>)}</tbody></table>
    <h3>All totals in your chart</h3>
    <table><thead><tr><th>In your chart</th><th>Totals</th></tr></thead><tbody>{r.totals.map(t => <tr key={t.kind}><th scope="row">{KING_LABELS[t.kind]}</th><td>{t.numbers.join(', ')}</td></tr>)}</tbody></table>
    <h3>Step 2: check the neighbouring digits</h3>
    <p>Read the number from left to right. After each digit, look for a digit from the benefic column, then the neutral one. A digit that is in neither column makes a pair to avoid.</p>
    <table><thead><tr><th>After</th><th>Benefic</th><th>Neutral</th></tr></thead><tbody>{r.next.map(n => <tr key={n.digit}><th scope="row">{n.digit}</th><td>{n.good.join(', ') || '–'}</td><td>{n.fine.join(', ') || '–'}</td></tr>)}</tbody></table>
    <p>Also avoid 00, 22, 44, 77, 88 and 99, and any digit three times in a row.</p>
    {!!r.alternatives.length && <><h3>The numbers you asked about</h3><p>The best choice comes first.</p><table><thead><tr><th>Mobile number</th><th>Total</th><th>In your chart</th><th>On the avoid list</th></tr></thead><tbody>{r.alternatives.map(a => <tr key={a.digits}><th scope="row" translate="no">{a.digits}</th><td>{a.total} / {a.number}</td><td>{KING_LABELS[a.result]}</td><td>{list(a.marked)}</td></tr>)}</tbody></table></>}
  </>],
  ['Changing your number and next steps', (r, {currency}) => <>
    <p>If you decide to change your number, do it in this order so that nothing is lost:</p>
    <ol><li>Buy the new number and keep the old SIM active for at least three months.</li><li>Update your bank, Aadhaar, PAN and UPI first, because they send one-time passwords.</li><li>Use the change-number option in WhatsApp to move your chats.</li><li>Tell family, clients and your office, and update your visiting card and profiles.</li></ol>
    <h3>Your phone every day</h3>
    <p>{`Choose a wallpaper or phone cover in one of your lucky colours: ${r.colours.use.join(', ')}.`}</p>
    <p>Read these lines once every morning before the first call:</p>
    <ul>{PHONE_AFFIRMATIONS.map(line => <li key={line}>{line}</li>)}</ul>
    <p>Keep up your birth-number remedy during the change. A better number supports you; it does not replace the remedy.</p>
    <Closing id="consult-mobile" currency={currency} gives="Your number read the way Adarshh reads it: its total against both birth numbers, every pair of digits, the remedy for each problem, and the exact steps to choose and switch to a better number.">This report gives you the method to check any number yourself. If you would rather choose with Adarshh, send him the numbers you are offered; he checks each one against your full chart and the work you will use it for.</Closing>
  </>],
];
