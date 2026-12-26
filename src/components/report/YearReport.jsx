import {KUA, MISSING, NUMBERS} from '../../lib/numerology';
import {CALLED_BY, COUPLE_RESULTS, YEAR_LAYERS, YEAR_STEPS, YEAR_WITH_BIRTH} from '../../data/reportReadings';
import {LOVE_YEAR_THEMES} from '../../data/reportGuidance';
import {AREA_REMEDIES, BEAD_CARE, DIRECTIONS, RUDRAKSHA} from '../../data/remedyPieces';
import {BIRTH_LIFE, GRID_LIFE, LAYER_LIFE, PERIOD_LIFE, PERIOD_STORY, PLANE_LIFE, YEAR_LIFE} from '../../data/yearLife';
import {LoShuGrid, markCells, NumberReadings, PlaneReadings} from './LoShuGrid';
import {Calc, Closing, CoreRemedy, Facts, formatDay, RELATION, RemedyCase, RemedyKit} from './parts';
import {BeadTable, PieceLink, ShopPieces} from './ShopPieces';
import LocalizedContent from '../../i18n/LocalizedContent';

const plain = text => text.replace(/\*\*/g, '');
const planetOf = n => `${n} · ${NUMBERS[n].planet}`;
const AREAS = Object.keys(AREA_REMEDIES);
const QUARTERS = ['January to March', 'April to June', 'July to September', 'October to December'];
const CALL_LABELS = {year: 'Year 2027', personalYear: 'Personal year', period: 'Maha Dasha'};

/** A short list of points. Components own their translation boundary, so it wraps itself in LocalizedContent. */
const Points = ({items}) => <LocalizedContent><ul>{items.map(item => <li key={item}>{item}</li>)}</ul></LocalizedContent>;

/** The numbers 2027 calls on, each with everything that calls it: {2: ['Year 2027', 'Maha Dasha'], …}. */
const callsOf = r => r.calls.reduce((all, [kind, n]) => ({...all, [n]: [...new Set([...(all[n] || []), CALL_LABELS[kind]])]}), {});

/** What the chart adds to one area of life, and the area's own remedy: practical steps, prayer, Vastu, Rudraksha and shop pieces. */
function AreaLife({r, area}) {
  const life = YEAR_LIFE[r.personal.number][area], remedy = AREA_REMEDIES[area], {bead, pieces} = r.pieces.areas[area];
  const kua = r.chart.kua && KUA[r.chart.kua].favourable.find(f => f.key === remedy.kua).direction;
  return <LocalizedContent><>
    <h3>{`For you, as Mulank ${r.chart.mulank}`}</h3><p>{BIRTH_LIFE[r.chart.mulank][area]}</p>
    <h3>What your Maha Dasha adds</h3>
    <ul>{r.periods.map(p => <li key={p.n}><b>{p.planet}</b>: <span>{PERIOD_LIFE[p.n][area]}</span></li>)}</ul>
    <section className="fr-missing"><h3>What may test you, and the remedy</h3>
      <div className="fr-current"><h5>What may test you</h5><p>{life.test}</p></div>
      <div className="fr-remedy-box"><h4>The remedy</h4>
        <h5>Do this</h5><ul>{life.steps.map(step => <li key={step}>{step}</li>)}</ul>
        <h5>Prayer</h5><p>{remedy.prayer}</p>
        <h5>Vastu</h5><p>{remedy.vastu}</p>{kua && <p>{remedy.kuaText.replace('{direction}', kua)}</p>}
        <h5>Rudraksha</h5><p><PieceLink slug={bead.slug}>{bead.name}</PieceLink> · <span>{bead.deity}</span></p><p>{bead.text}</p>
      </div>
    </section>
    <h3>Pieces that support it</h3>
    <table><thead><tr><th>Piece</th><th>How to use it</th></tr></thead><tbody>{pieces.map(p => <tr key={p.slug}><th scope="row"><PieceLink slug={p.slug}>{p.name}</PieceLink></th><td>{p.use}</td></tr>)}</tbody></table>
  </></LocalizedContent>;
}
/** The opening of an area chapter: the gift of the year, then how to use it. */
function Gift({r, area, children}) {
  const {gift, more} = YEAR_LIFE[r.personal.number][area];
  return <LocalizedContent><><h5>Your gift in 2027</h5><h3>{gift}</h3>{children}<p>{more}</p></></LocalizedContent>;
}
/** One direction of the home: whose place it is, what to do there and a piece that fits. */
function Direction({place, title}) {
  return <LocalizedContent><section className="fr-period"><h4>{title}</h4><p>{place.text}</p><Points items={place.steps}/>
    {place.piece && <p>A piece for this place: <PieceLink slug={place.piece.slug}>{place.piece.name}</PieceLink></p>}</section></LocalizedContent>;
}

/** "How your 2027 will be": the year read through a person's own numbers, with a remedy for everything the year may disturb. */
export const YEAR_PARTS = [
  {title: 'Celebrate your year', chapters: [1, 2, 3, 4, 5, 6]},
  {title: 'Your life in 2027', chapters: [7, 8, 9, 10, 11]},
  {title: 'Remedies, Rudraksha and Vastu', chapters: [12, 13, 14, 15, 16]},
  {title: 'Your plan', chapters: [17, 18]},
];
export const YEAR_CHAPTERS = [
  ['Celebrate your 2027', r => {
    const life = YEAR_LIFE[r.personal.number];
    return <>
      <h3>{life.headline}</h3><p>{life.celebrate}</p><p>{r.personal.reading}</p>
      <h3>What 2027 brings you</h3>
      <table><thead><tr><th>Part of life</th><th>Your gift</th></tr></thead><tbody>{AREAS.map(area => <tr key={area}><th scope="row">{AREA_REMEDIES[area].label}</th><td>{life[area].gift}</td></tr>)}</tbody></table>
      <h3>Your year in numbers</h3>
      <Facts rows={[['Personal year in 2027', `${r.personal.number} · ${r.personal.title}`], ['Number of the year 2027', planetOf(r.universal)], ['Mulank', planetOf(r.chart.mulank)], ['Bhagyank', planetOf(r.chart.bhagyank)], ['Maha Dasha in 2027', r.periods.map(p => p.planet).join(', ')], ['Name number', planetOf(r.names.number)]]}/>
      <Calc title="How your year is calculated" rows={[['Your personal year is Mulank + birth month number + the number of 2027.', r.personal.working], ['The year 2027 is the total of its own digits.', r.universalWorking]]}/>
      <h3>Your biggest opportunity</h3><p>{r.personal.opportunity}</p>
      <h3>What to be careful about</h3><p>{r.personal.caution}</p>
      <h3>Your first remedy</h3><p>{r.core.practices[0]?.how || r.core.simple[0]}</p>
      <p><a href="#fr-chapter-12">See every remedy for your numbers in chapter 12</a></p>
    </>;
  }],
  ['Your Lo Shu grid in 2027', r => {
    const calls = callsOf(r);
    return <>
      <LoShuGrid chart={r.chart} second={['What 2027 calls on', markCells(calls)]}/>
      <h3>The numbers 2027 calls on</h3>
      <p>The second grid shows the numbers that lead this year. Where you already have the number, the year is easy to use. Where it is missing, its remedy comes first.</p>
      <table><thead><tr><th>Number</th><th>Called by</th><th>In your grid</th><th>What it means for 2027</th></tr></thead><tbody>{Object.keys(calls).map(Number).map(n => <tr key={n}><th scope="row">{planetOf(n)}</th><td>{calls[n].join(', ')}</td><td>{r.chart.counts[n] ? `${r.chart.counts[n]} ×` : 'Missing'}</td><td>{GRID_LIFE[n][r.chart.counts[n] ? 'have' : 'missing']}</td></tr>)}</tbody></table>
      <h3>All nine numbers in your grid</h3>
      <NumberReadings chart={r.chart} also={['In 2027', n => GRID_LIFE[n][r.chart.counts[n] ? 'have' : 'missing']]}/>
      <h3>Your planes and yogs in 2027</h3>
      <p>Each row, column and diagonal of the grid is a plane. A full plane is a strength you can lean on this year.</p>
      <PlaneReadings chart={r.chart} reading={p => PLANE_LIFE[p.key][p.status]}/>
    </>;
  }],
  ['The energy of 2027 and your numbers', r => <>
    <p>2027 adds up to 11, a master number, and then to 2, the number of the Moon. It is a year of water: feelings, care, partnership and patience. What was started in 2026 now needs nurturing rather than force.</p>
    <table><thead><tr><th>Your number</th><th>Number</th><th>With 2027</th></tr></thead><tbody>{r.layers.map(l => <tr key={l.key}><th scope="row">{YEAR_LAYERS[l.key].label}</th><td>{planetOf(l.number)}</td><td>{RELATION[l.relation]}</td></tr>)}</tbody></table>
    <h3>How each of your numbers meets the year</h3>
    {r.layers.map(l => <section key={l.key} className="fr-period"><h4>{`${YEAR_LAYERS[l.key].label} ${l.number} · ${RELATION[l.relation]}`}</h4><p>{YEAR_LAYERS[l.key][l.relation]}</p><p>{LAYER_LIFE[l.key][l.relation]}</p></section>)}
  </>],
  ['Adarshh’s 2027 reading for your birth number', r => <>
    <p className="fr-label">{`Mulank ${r.chart.mulank}`}</p>
    <p>{plain(r.birthReading.outlook)}</p>
    {!!r.areas.length && <><h3>Where 2027 concerns you most</h3><table><thead><tr><th>Area</th><th>What to focus on</th></tr></thead><tbody>{r.areas.map(a => <tr key={a.area}><th scope="row">{a.area}</th><td>{a.focus}</td></tr>)}</tbody></table></>}
    <section className="fr-missing"><h3>What 2027 may disturb, and the remedy</h3>
      <div className="fr-current"><h5>What to watch</h5><ul>{r.birthReading.watch.map(([lead, text]) => <li key={lead}><b>{lead}</b> {plain(text)}</li>)}</ul></div>
      <div className="fr-remedy-box"><h4>The remedy</h4><ul>{r.birthReading.remedies.map(item => <li key={item}>{item}</li>)}</ul></div>
    </section>
  </>],
  ['Your personal year', r => <>
    <h3>{`Personal year ${r.personal.number}`}</h3>
    <p>{r.personal.title}</p><Points items={r.personal.points.year}/><p>{YEAR_WITH_BIRTH[r.personal.withBirth]}</p>
    <h3>How to use it</h3>
    <p>A personal year runs through all of 2027 and is one step in a cycle of nine. What you do this year prepares the next step, so finish this year’s work inside this year.</p>
    <h3>Your number of the year in your grid</h3><p>{GRID_LIFE[r.personal.number][r.chart.counts[r.personal.number] ? 'have' : 'missing']}</p>
  </>],
  ['Your Maha Dasha in 2027', (r, {locale}) => <>
    <p>{r.periods.length > 1 ? 'Your Maha Dasha changes on your birthday in 2027, so the year has two different halves.' : 'One Maha Dasha runs through the whole of 2027.'}</p>
    <p>A Maha Dasha is a long period led by one planet. It is the background of the year: the personal year says what to do, and the Maha Dasha says how it will feel.</p>
    {r.periods.map(p => <section className="fr-period" key={p.from}><h3>{planetOf(p.n)}</h3><p className="fr-label" translate="no">{formatDay(p.starts, locale)} – {formatDay(p.ends, locale)}</p><p>{p.theme}</p>
      <h4>How it feels</h4><p>{PERIOD_STORY[p.n].feel}</p>
      <h4>How to use it in 2027</h4><p>{PERIOD_STORY[p.n].use}</p>
      <dl><div><dt>Work & skills</dt><dd>{p.work}</dd></div><div><dt>Priority</dt><dd>{p.focus}</dd></div><div><dt>Watch for</dt><dd>{p.watch}</dd></div></dl>
      <h4>The remedy of this period</h4><p>{PERIOD_STORY[p.n].remedy}</p></section>)}
    <p>The chapters on health, love, career, business and money show what this period adds to each of them.</p>
  </>],
  ['Your health in 2027', r => <>
    <Gift r={r} area="health"><p>{r.personal.health}</p></Gift>
    <AreaLife r={r} area="health"/>
    <p className="fr-note">This chapter speaks of energy and daily habits in the traditional way. It is not a medical opinion. For any complaint, please see a doctor first.</p>
  </>],
  ['Love, marriage and family in 2027', (r, {locale}) => {
    const love = LOVE_YEAR_THEMES[r.personal.number], status = r.relationshipReading.status;
    return <>
      <Gift r={r} area="love"><p>{love.heading}</p></Gift>
      {['single', 'unspecified'].includes(status) && <><h4>If you are single</h4><p>{love.single}</p></>}
      {status !== 'single' && <><h4>{status === 'developing' ? 'If a connection is developing' : 'If you are already in a relationship'}</h4><p>{love.committed}</p></>}
      <h3>Your relationships in 2027</h3><Points items={r.personal.points.relation}/>
      <h3>What could go wrong, and how to mend it</h3><p>{r.profiles.birth.relationship.friction}</p><p>{r.profiles.birth.relationship.repair}</p>
      <AreaLife r={r} area="love"/>
      {r.partner && <><h3>The second person’s 2027</h3><p>Date of birth: <span translate="no">{formatDay(r.partner.dob, locale)}</span></p>
        <Facts rows={[['Your personal year', r.personal.number], ['Their personal year', r.partner.personal.number]]}/>
        <p>{r.partner.personal.reading}</p><p>{COUPLE_RESULTS[r.partner.yearPairing][1]}</p></>}
    </>;
  }],
  ['Your career in 2027', r => <>
    <Gift r={r} area="career"><p>{r.personal.career}</p></Gift>
    <Points items={r.personal.points.career}/><p>{r.work.birth[1]}</p>
    <AreaLife r={r} area="career"/>
  </>],
  ['Your business in 2027', r => <>
    <Gift r={r} area="business"/>
    <Points items={r.personal.points.business}/>
    <p>If you have a job today, read this chapter for the business you may start, or for the part of your work that you run yourself.</p>
    <AreaLife r={r} area="business"/>
  </>],
  ['Your money in 2027', r => <>
    <Gift r={r} area="money"><p>{r.personal.money}</p></Gift>
    <h3>Your habits with money</h3><Points items={r.profiles.birth.money}/>
    <AreaLife r={r} area="money"/>
  </>],
  ['Your numbers and their remedies', r => <>
    <p>Each point below comes from your own numbers. Its remedy follows straight away. You do not need to do everything: begin with the first two and add the rest slowly.</p>
    <CoreRemedy set={r.core}/>
    {r.missing.map(m => <RemedyCase key={m.number} title={`Missing number ${m.number} · ${m.set.planet}`} problem={[MISSING[m.number], ...(m.calledBy ? [CALLED_BY[m.calledBy]] : []), GRID_LIFE[m.number].missing]} set={m.set}>
      <h5>{`Vastu · ${DIRECTIONS[m.number].direction}`}</h5><p>{DIRECTIONS[m.number].steps[0]}</p>
      <h5>Rudraksha</h5><p><PieceLink slug={RUDRAKSHA[m.number].slug}>{RUDRAKSHA[m.number].name}</PieceLink></p>
    </RemedyCase>)}
    {r.difficult.map(l => <RemedyCase key={l.key} title={`${YEAR_LAYERS[l.key].label} ${l.number} against 2027`} problem={YEAR_LAYERS[l.key].enemy} steps={YEAR_STEPS[l.key]}/>)}
  </>],
  ['Your Rudraksha', r => <>
    <p>Rudraksha means “the eye of Shiva”. Every bead has natural lines called mukhi, or faces, and tradition gives each mukhi a deity and a planet. These are the beads that belong to your numbers and to your 2027.</p>
    <BeadTable beads={r.pieces.beads}/>
    <p>One bead is enough to begin with. Start with the first one, wear it for a few months, and add another only when you feel a need for it.</p>
    <h3>How to wear it</h3><ol>{BEAD_CARE.map(step => <li key={step}>{step}</li>)}</ol>
    <p>Rudraksha is worn by women and men of every age. Tradition also asks you to keep it away from the cremation ground, and to wear it with respect rather than as decoration.</p>
  </>],
  ['Vastu for your home and work', r => {
    const missing = r.pieces.directions.filter(d => d.focus && d.number !== r.universal), rest = r.pieces.directions.filter(d => !d.focus && d.number !== r.universal);
    const year = r.pieces.directions.find(d => d.number === r.universal);
    return <>
      <p>Every number of your grid has a place in your home. When a number is missing in your birth date, its direction is the place to care for first.</p>
      <h3>The direction of 2027</h3><Direction place={year} title={`${year.direction} · ${planetOf(year.number)}`}/>
      {!!missing.length && <><h3>The directions of your missing numbers</h3>{missing.map(d => <Direction key={d.number} place={d} title={`${d.direction} · ${planetOf(d.number)}`}/>)}</>}
      <h3>The other directions of your home</h3>
      <table><thead><tr><th>Direction</th><th>What to do</th></tr></thead><tbody>{rest.map(d => <tr key={d.number}><th scope="row">{`${d.direction} · ${planetOf(d.number)}`}</th><td>{d.steps[0]}<br/>{d.steps[1]}</td></tr>)}</tbody></table>
      <h3>At your workplace</h3><p>{AREA_REMEDIES.career.vastu}</p><p>{AREA_REMEDIES.business.vastu}</p>
      {r.chart.kua && <><h3>{`Your own directions, from Kua ${r.chart.kua}`}</h3><table><thead><tr><th>For</th><th>Face this direction</th></tr></thead><tbody>{KUA[r.chart.kua].favourable.map(f => <tr key={f.key}><th scope="row">{f.label}</th><td>{f.direction}</td></tr>)}</tbody></table></>}
      <p className="fr-note">Begin with cleaning, light and moving things. Do not break a wall or shift a kitchen because of a report: a change like that needs your floor plan and a proper visit.</p>
    </>;
  }],
  ['Your 2027 remedy kit', r => <RemedyKit kit={r.kit} colours={r.colours} person={r.names.name}/>],
  ['Your pieces from our crystal shop', r => <ShopPieces pieces={r.pieces} mulank={r.chart.mulank}/>],
  ['Your plan for every quarter', r => <>
    <p>Do your remedies first and the plan second. At the end of each quarter, note what changed and keep the practices that helped.</p>
    {QUARTERS.map((quarter, i) => <section key={quarter} className="fr-period"><h3>{quarter}</h3><p><b>{r.personal.plan[i]}</b></p><p>{YEAR_LIFE[r.personal.number].quarters[i]}</p></section>)}
    <h3>Questions to ask at the end of every quarter</h3>
    <Points items={['Which remedy did I keep, and which one did I drop?', 'What went better than I expected, in health, love, work and money?', 'What one thing will I finish in the next three months?']}/>
  </>],
  ['Your next steps', (r, {currency}) => <>
    <h3>For your family</h3><p>This reading belongs to you alone. Each person in your home has their own grid, personal year and Maha Dasha, so the same 2027 asks something different of each of them. Reading your charts side by side is a good way to plan the year together.</p>
    <Closing id="consult-blueprint" currency={currency} gives="Your Lo Shu grid and what 2027 asks of it, your personal year and Maha Dasha, a full chapter each for health, love, career, business and money, the remedy, Rudraksha, Vastu and piece that suit your own chart, and a plan for every quarter.">A report reads the year from your numbers; it cannot see the decision in front of you. In a session, Adarshh hears your situation, puts your remedies in the right order for it and helps you choose the timing.</Closing>
  </>],
];
