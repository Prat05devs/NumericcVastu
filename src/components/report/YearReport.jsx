import {MISSING, NUMBERS} from '../../lib/numerology';
import {CALLED_BY, COUPLE_RESULTS, YEAR_LAYERS, YEAR_STEPS, YEAR_WITH_BIRTH} from '../../data/reportReadings';
import {LOVE_YEAR_THEMES} from '../../data/reportGuidance';
import {Calc, Closing, CoreRemedy, Facts, formatDay, RELATION, RemedyCase, RemedyKit} from './parts';
import LocalizedContent from '../../i18n/LocalizedContent';

const plain = text => text.replace(/\*\*/g, '');
const planetOf = n => `${n} · ${NUMBERS[n].planet}`;

/** A short list of points. Components own their translation boundary, so it wraps itself in LocalizedContent. */
const Points = ({items}) => <LocalizedContent><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></LocalizedContent>;

/** "How your 2027 will be": the year read through a person's own numbers, with a remedy for everything the year may disturb. */
export const YEAR_PARTS = [
  {title: 'Your year', chapters: [1, 2, 3, 4]},
  {title: 'Problems and remedies', chapters: [5, 6]},
  {title: 'Your life in 2027', chapters: [7, 8, 9]},
];
export const YEAR_CHAPTERS = [
  ['Your 2027 at a glance', r => <>
    <p>{r.personal.reading}</p>
    <Facts rows={[['Personal year in 2027', `${r.personal.number} · ${r.personal.title}`], ['Number of the year 2027', planetOf(r.universal)], ['Mulank', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)], ['Maha Dasha in 2027', r.periods.map(p => p.planet).join(', ')], ['Name number', planetOf(r.names.number)]]}/>
    <Calc title="How your year is calculated" rows={[['Your personal year is Mulank + birth month number + the number of 2027.', r.personal.working], ['The year 2027 is the total of its own digits.', r.universalWorking]]}/>
    <h3>Your biggest opportunity</h3><p>{r.personal.opportunity}</p>
    <h3>What to be careful about</h3><p>{r.personal.caution}</p>
    <h3>Your first remedy</h3><p>{r.core.practices[0]?.how || r.core.simple[0]}</p>
    <p><a href="#fr-chapter-5">See every problem with its remedy in chapter 5</a></p>
  </>],
  ['The energy of 2027 and your numbers', r => <>
    <p>2027 adds up to 11, a master number, and then to 2, the number of the Moon. It is a year of water: feelings, care, partnership and patience. What was started in 2026 now needs nurturing rather than force.</p>
    <h3>How each of your numbers meets the year</h3>
    <table><thead><tr><th>Your number</th><th>Number</th><th>With 2027</th><th>What it means</th></tr></thead><tbody>{r.layers.map(l => <tr key={l.key}><th scope="row">{YEAR_LAYERS[l.key].label}</th><td>{l.number}</td><td>{RELATION[l.relation]}</td><td>{YEAR_LAYERS[l.key][l.relation]}</td></tr>)}</tbody></table>
  </>],
  ['Adarshh’s 2027 reading for your birth number', r => <>
    <p className="fr-label">{`Mulank ${r.chart.mulank}`}</p>
    <p>{plain(r.birthReading.outlook)}</p>
    {!!r.areas.length && <><h3>Where 2027 concerns you most</h3><table><thead><tr><th>Area</th><th>What to focus on</th></tr></thead><tbody>{r.areas.map(a => <tr key={a.area}><th scope="row">{a.area}</th><td>{a.focus}</td></tr>)}</tbody></table></>}
    <section className="fr-missing"><h3>What 2027 may disturb, and the remedy</h3>
      <div className="fr-current"><h5>What is going wrong</h5><ul>{r.birthReading.watch.map(([lead, text]) => <li key={lead}><b>{lead}</b> {plain(text)}</li>)}</ul></div>
      <div className="fr-remedy-box"><h4>The remedy</h4><ul>{r.birthReading.remedies.map(item => <li key={item}>{item}</li>)}</ul></div>
    </section>
  </>],
  ['Your personal year and Maha Dasha', (r, {locale}) => <>
    <h3>{`Personal year ${r.personal.number}`}</h3>
    <p>{r.personal.title}</p><Points items={r.personal.points.year}/><p>{YEAR_WITH_BIRTH[r.personal.withBirth]}</p>
    <h3>Your Maha Dasha in 2027</h3>
    <p>{r.periods.length > 1 ? 'Your Maha Dasha changes on your birthday in 2027, so the year has two different halves.' : 'One Maha Dasha runs through the whole of 2027.'}</p>
    {r.periods.map(p => <div className="fr-period" key={p.from}><h4>{planetOf(p.n)}</h4><p className="fr-label" translate="no">{formatDay(p.starts, locale)} – {formatDay(p.ends, locale)}</p><p>{p.theme}</p>
      <dl><div><dt>Work & skills</dt><dd>{p.work}</dd></div><div><dt>Priority</dt><dd>{p.focus}</dd></div><div><dt>Watch for</dt><dd>{p.watch}</dd></div></dl></div>)}
  </>],
  ['What is going wrong, and its remedies', r => <>
    <p>Each problem below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={[MISSING[m.number], ...(m.wanted ? [CALLED_BY[m.calledBy]] : [])]} set={m.set}/>)}
    {r.difficult.map(l => <RemedyCase key={l.key} title={`${YEAR_LAYERS[l.key].label} ${l.number} against 2027`} problem={YEAR_LAYERS[l.key].enemy} steps={YEAR_STEPS[l.key]}/>)}
  </>],
  ['Your 2027 remedy kit', r => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name}/>],
  ['Career, business and money', r => <>
    <h3>Career in 2027</h3><p>{r.personal.career}</p><Points items={r.personal.points.career}/><p>{r.work.birth[1]}</p>
    <h3>Business in 2027</h3><Points items={r.personal.points.business}/>
    <h3>Money</h3><p>{r.personal.money}</p><p>{r.profiles.birth.money[0]}</p>
    <h3>Health and energy</h3><p>{r.personal.health}</p>
  </>],
  ['Love, marriage and family', (r, {locale}) => {
    const love = LOVE_YEAR_THEMES[r.personal.number], status = r.relationshipReading.status;
    return <>
      <h3>{love.heading}</h3>
      {['single', 'unspecified'].includes(status) && <><h4>If you are single</h4><p>{love.single}</p></>}
      {status !== 'single' && <><h4>{status === 'developing' ? 'If a connection is developing' : 'If you are already in a relationship'}</h4><p>{love.committed}</p></>}
      <h3>Your relationships in 2027</h3><Points items={r.personal.points.relation}/>
      <h3>What could go wrong, and how to mend it</h3><p>{r.profiles.birth.relationship.friction}</p><p>{r.profiles.birth.relationship.repair}</p>
      {r.partner && <><h3>The second person’s 2027</h3><p>Date of birth: <span translate="no">{formatDay(r.partner.dob, locale)}</span></p>
        <Facts rows={[['Your personal year', r.personal.number], ['Their personal year', r.partner.personal.number]]}/>
        <p>{r.partner.personal.reading}</p><p>{COUPLE_RESULTS[r.partner.yearPairing][1]}</p></>}
    </>;
  }],
  ['Your 2027 plan and next steps', (r, {currency}) => <>
    <table><thead><tr><th>Quarter</th><th>Your aim</th></tr></thead><tbody>{['January to March', 'April to June', 'July to September', 'October to December'].map((quarter, i) => <tr key={quarter}><th scope="row">{quarter}</th><td>{r.personal.plan[i]}</td></tr>)}</tbody></table>
    <p>Do your remedies first and the plan second. At the end of each quarter, note what changed and keep the practices that helped.</p>
    <Closing id="consult-blueprint" currency={currency} gives="Your personal year and Maha Dasha for 2027, what the year means for your work, business, money and relationships, the remedy for each point that needs one, and a plan for every quarter.">A report reads the year from your numbers; it cannot see the decision in front of you. In a session, Adarshh hears your situation, puts your remedies in the right order for it and helps you choose the timing.</Closing>
  </>],
];
