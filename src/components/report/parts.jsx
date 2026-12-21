import {Fragment} from 'react';
import LocalizedContent from '../../i18n/LocalizedContent';
import {contact} from '../../data/contact';
import {offerCatalog, formatPrice} from '../../data/offers';
import {absoluteUrl} from '../../lib/site';
import {whatsappUrl} from '../../lib/whatsapp';

/** Building blocks shared by every PDF report. lib/report/pdf.jsx lays out the class names used here. */
export const list = numbers => numbers.length ? numbers.join(', ') : 'None';
export const RELATION = {friend: 'Friendly', enemy: 'Enemy', neutral: 'Neutral', shortTerm: 'Short-term only', double: 'Repeated challenging pair'};
/** A date in the report's language; takes an ISO date or a Date. */
export const formatDay = (value, locale, options = {day: 'numeric', month: 'long', year: 'numeric'}) => (value instanceof Date ? value : new Date(`${value}T00:00:00`)).toLocaleDateString(locale === 'hi' ? 'hi-IN' : 'en-IN', options);
export const offerUrl = offer => absoluteUrl(`/${offer.kind === 'course' ? 'courses' : 'consultations'}/${offer.slug}`);
export const findOffer = id => offerCatalog.offers.find(offer => offer.id === id);

export function ChapterSection({number, title, children}) {
  return <LocalizedContent><section className="fr-page" id={`fr-chapter-${number}`} data-chapter={number}><h2>{title}</h2>{children}</section></LocalizedContent>;
}
export function Facts({rows}) {return <LocalizedContent><dl className="fr-facts">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></LocalizedContent>}
export function Calc({title = 'How it is calculated', rows}) {
  return <LocalizedContent><div className="fr-calc"><h4>{title}</h4>{rows.map(([label, working]) => <div key={label}><p>{label}</p><p className="fr-eq" translate="no">{working}</p></div>)}</div></LocalizedContent>;
}
/** A consultation (or course) that takes the chapter further, with its fee in the buyer's currency. */
export function Next({id, label = 'Go deeper with Adarshh', currency, children}) {
  const offer = findOffer(id);
  if (!offer) return null;
  const url = offerUrl(offer);
  return <LocalizedContent><aside className="fr-offer"><p className="fr-offer-label">{label}</p><h4>{offer.name}</h4><p className="fr-offer-price" translate="no">{formatPrice(offer, undefined, currency)}</p><p>{children}</p><p className="fr-offer-link"><a href={url}>{offer.kind === 'course' ? 'See the course' : 'Book this session'}</a> <span translate="no">{url.replace('https://', '')}</span></p></aside></LocalizedContent>;
}

const KIND = {wear: 'What to wear', place: 'Vastu and placement', worship: 'Prayer', service: 'Service and donation'};
/** One problem, answered straight away by its remedies. `set` comes from lib/report/models/remedies.js; `steps` are practical fixes. */
export function RemedyCase({title, problem, set, steps = []}) {
  return <LocalizedContent><section className="fr-missing">
    <h3>{title}</h3>
    <div className="fr-current"><h5>What is going wrong</h5>{[].concat(problem).map(text => <p key={text}>{text}</p>)}</div>
    <div className="fr-remedy-box"><h4>The remedy</h4>
      {!!steps.length && <ul>{steps.map(step => <li key={step}>{step}</li>)}</ul>}
      {set && <><h5>Everyday practice</h5><p>{set.habit}</p>
        {set.practices.map(p => <div key={p.id}><h5>{KIND[p.kind]} · {p.title}</h5><p>{p.how}</p><p className="fr-when">When: {p.rhythm}</p></div>)}
        {!!set.simple.length && <><h5>Traditional remedies</h5><ul>{set.simple.map(item => <li key={item}>{item}</li>)}</ul></>}</>}
    </div>
  </section></LocalizedContent>;
}
/** A person's birth-number remedy: the base every other remedy rests on. */
export function CoreRemedy({set, title}) {
  return <LocalizedContent><section className="fr-missing"><h3>{title || `Strengthen your birth number ${set.number} · ${set.planet}`}</h3>
    <p>Your Mulank is with you every day, so its remedy comes first. When this number is strong, the others are easier to manage.</p>
    <div className="fr-remedy-box"><h4>The remedy</h4><p className="fr-label">{set.day}</p>
      {set.practices.map(p => <div key={p.id}><h5>{KIND[p.kind]} · {p.title}</h5><p>{p.how}</p><p className="fr-when">When: {p.rhythm}</p></div>)}
      {!!set.simple.length && <ul>{set.simple.map(item => <li key={item}>{item}</li>)}</ul>}
      <h5>Everyday practice</h5><p>{set.habit}</p></div>
  </section></LocalizedContent>;
}
/** The whole remedy plan in one place: colours, daily and weekly practices, then the items and how to get them. */
export function RemedyKit({kit, colours, person, currency}) {
  return <LocalizedContent><>
    <p>Everything from the earlier chapters, gathered into one routine. Start with the practices, which cost nothing, and add the items as support.</p>
    {colours && <><h3>Your colours</h3><Facts rows={[['Colours to use', colours.use.join(', ') || 'None'], ['Colours to avoid', colours.avoid.join(', ') || 'None']]}/></>}
    {!!kit.week.length && <><h3>Your weekly routine</h3><table><thead><tr><th>Day</th><th>Practice</th></tr></thead><tbody>{kit.week.map(({day, practices}) => <tr key={day}><th scope="row">{day}</th><td>{practices.map((p, i) => <Fragment key={p.id}>{!!i && <br/>}{p.how}</Fragment>)}</td></tr>)}</tbody></table></>}
    {!!kit.daily.length && <><h3>Regular practices</h3><ul>{kit.daily.map(item => <li key={item}>{item}</li>)}</ul></>}
    {!!kit.items.length && <><h3>Your remedy items</h3>
      <table><thead><tr><th>Item</th><th>How to use it</th><th>Before you buy</th></tr></thead><tbody>{kit.items.map(p => <tr key={p.id}><th scope="row">{p.title}</th><td>{p.how}</td><td>{p.review ? 'Ask Adarshh first: this number needs care in your chart.' : 'Suitable to start with.'}</td></tr>)}</tbody></table>
      <GetItems items={kit.items} person={person}/></>}
    <Next id="consult-blueprint" label="Your personal remedy plan" currency={currency}>Not sure which remedy to begin with, or for how long? Adarshh reads your whole chart and gives you a remedy plan in the right order, including which stone, mala or yantra suits you.</Next>
    <p className="fr-note">Remedies are traditional practices that support your own effort. They do not guarantee a result and do not replace medical, legal or financial advice.</p>
  </></LocalizedContent>;
}
/** Items are ordered on WhatsApp, where the team confirms the right piece. Point this at the shop once it opens. */
function GetItems({items, person}) {
  const message = `Namaste, I would like the remedy items from my numerology report${person ? ` (${person})` : ''}: ${items.map(p => p.title).join(', ')}.`;
  return <LocalizedContent><aside className="fr-offer"><p className="fr-offer-label">Get your remedy items</p><h4>Ordered from NumericcVaastu, checked for your chart</h4><p className="fr-offer-price"/><p>Send us your list on WhatsApp. The team confirms which items suit your chart, the price and delivery before you pay.</p><p className="fr-offer-link"><a href={whatsappUrl(contact.whatsapp, message)}>Ask for my remedy items</a> <span translate="no">WhatsApp {contact.phone}</span></p></aside></LocalizedContent>;
}
/** The last page of every short report. */
export function Closing({currency, id, children, complete = true}) {
  return <LocalizedContent><>
    <Next id={id} currency={currency}>{children}</Next>
    {complete && <><h3>See all your numbers</h3><p>This report answers one question. The Complete Numerology Report reads your whole chart in 19 chapters: both grids, career, money, love, six years ahead and every missing number with its remedies.</p><p><a href={absoluteUrl('/numerology-report')}>See the complete report</a></p></>}
    <h3>Talk to the team</h3><p>Call or WhatsApp, or email, and mention this report.</p><p translate="no">{contact.phone} · {contact.email} · www.numericcvaastu.com</p>
    <p className="fr-note">Numerology is an interpretive tradition; this report does not replace medical, financial, legal or other professional advice.</p>
  </></LocalizedContent>;
}
/** A short report from its list of chapters: [title, (report, {locale, currency}) => content]. */
export function ShortReport({chapters, label, report, locale, currency}) {
  return <LocalizedContent><article className="full-report" aria-label={label}>{chapters.map(([title, content], i) => <ChapterSection key={title} number={i + 1} title={title}>{content(report, {locale, currency})}</ChapterSection>)}</article></LocalizedContent>;
}
