import Link from 'next/link';
import Image from 'next/image';
import {ArrowUpRight, CalendarHeart, Check, Grid3x3, Orbit, PenLine, ScrollText, Smartphone} from 'lucide-react';
import LocalizedContent from '../i18n/LocalizedContent';
import Breadcrumbs from './Breadcrumbs';
import {SiteFooter} from './SiteChrome';
import Price from './Price';
import PromoBadge from './PromoBadge';
import ReportOrder from './ReportOrder';
import {EDITIONS} from './report/editions';
import {reportOfferFor} from '../data/offers';
import {reportPages} from '../data/reportPages';
import {faqPage, ids} from '../lib/schema';
import {absoluteUrl, siteUrl, jsonLdHtml} from '../lib/site';

const tools = [
  {href: '/numerology-calculator', icon: Grid3x3, title: 'Free Lo Shu grid calculator', text: 'Your Lo Shu grid, Kua number, planes and yogs, name number and phone compatibility.'},
  {href: '/vedic-numerology-calculator', icon: Orbit, title: 'Free Vedic numerology calculator', text: 'Your Vedic numerology kundli, planetary numbers, name number and phone compatibility.'},
];
const ICONS = {complete: ScrollText, 'year-2027': CalendarHeart, name: PenLine, mobile: Smartphone};
const PART_COUNT = {3: 'in three parts.', 4: 'in four parts.'};

/**
 * One report, sold on its own page: visitors can pay straight away instead of going through a free calculator first.
 * What it contains comes from the report itself (EDITIONS) and the price from its offer, so the page never disagrees
 * with the PDF or the checkout. Copy: data/reportPages.js.
 */
export default function ReportSalesPage({page}) {
  const {kind, path, name, title, answer, faqs, reading} = page;
  const offer = reportOfferFor(kind), {chapters, parts} = EDITIONS[kind];
  const product = {
    '@context': 'https://schema.org', '@type': 'Product', name: offer.name, description: answer, url: `${siteUrl}${path}`, image: absoluteUrl(offer.image),
    brand: {'@id': ids.business}, category: 'Numerology report (PDF)',
    offers: [['INR', offer.pricePaise], ['USD', offer.priceUsdCents]].map(([priceCurrency, minor]) => ({'@type': 'Offer', price: minor / 100, priceCurrency, availability: 'https://schema.org/InStock', url: `${siteUrl}${path}#order`})),
  };
  return <LocalizedContent><>
    <main id="main" className="hv nv-report-page">
      <section className="hv-section hv-cream"><div className="hv-wrap">
        <Breadcrumbs className="breadcrumbs hv-crumbs" items={[...(kind === 'complete' ? [] : [[reportPages[0].name, reportPages[0].path]]), [name, path]]}/>
        <div className="hv-head">
          <div><span className="hv-eyebrow">{`${name} · PDF`}</span><h1 className="nv-calc-title">{title[0]} <em>{title[1]}</em></h1></div>
          <div className="hv-head__aside"><p>{answer}</p></div>
        </div>
        <div className="nr-buy">
          <div className="nr-buy__price"><PromoBadge offer={offer}/><strong><Price offer={offer}/></strong><span>One-time payment · PDF in English and Hindi</span></div>
          <ul className="nr-buy__facts">{offer.inclusions.map((item) => <li key={item}><Check size={16} aria-hidden="true"/>{item}</li>)}</ul>
          <a className="hv-button hv-button--gold" href="#order">Get my report <ArrowUpRight size={18}/></a>
        </div>
      </div></section>

      <section className="hv-section hv-wrap" id="order" aria-labelledby="nr-order">
        <span className="hv-eyebrow">Step 1 of 2</span>
        <h2 id="nr-order">Your details, <em>then payment.</em></h2>
        <p className="nr-note">The report is built from these details. Next, add your WhatsApp number and pay; the PDF opens as soon as the payment is confirmed.</p>
        <ReportOrder key={kind} kind={kind} readingHref={reading}/>
      </section>

      <section className="hv-section hv-tint" aria-labelledby="nr-inside"><div className="hv-wrap">
        <span className="hv-eyebrow">What you get</span>
        <h2 id="nr-inside">{`${chapters.length} chapters,`} <em>{PART_COUNT[parts.length]}</em></h2>
        <div className="nr-parts">{parts.map((part) => <div key={part.title} className="nr-part">
          <h3>{part.title}</h3>
          <ol start={part.chapters[0]}>{part.chapters.map((n) => <li key={n}>{chapters[n - 1]}</li>)}</ol>
        </div>)}</div>
        <h3 className="nr-look__title">Pages from a sample report</h3>
        <div className="nr-look">{[1, 2, 3].map((n) => <Image key={n} src={`/images/reports/${kind}-${n}.webp`} alt={`${name}: sample page ${n}`} width={900} height={1273} sizes="(max-width: 700px) 60vw, 360px"/>)}</div>
      </div></section>

      <section className="hv-section hv-wrap" aria-labelledby="nr-others">
        <span className="hv-eyebrow">Personal PDF reports</span>
        <h2 id="nr-others">Our other <em>reports.</em></h2>
        <div className="nr-tools">{reportPages.filter((other) => other.kind !== kind).map((other) => { const Icon = ICONS[other.kind]; return <Link key={other.path} href={other.path} className="nr-tool">
          <Icon size={26} aria-hidden="true"/><strong>{other.name}</strong><span>{other.card}</span><b><Price offer={reportOfferFor(other.kind)}/></b><small>See this report <ArrowUpRight size={15}/></small>
        </Link>; })}</div>
      </section>

      <section className="hv-section hv-wrap" aria-labelledby="nr-free">
        <span className="hv-eyebrow">Try it free first</span>
        <h2 id="nr-free">Start with the <em>free tools.</em></h2>
        <p className="nr-note">Both calculators are free and show your basic numbers straight away. The reports add the full reading, remedies and what to do next.</p>
        <div className="nr-tools">{tools.map(({href, icon: Icon, title: tool, text}) => <Link key={href} href={href} className="nr-tool">
          <Icon size={26} aria-hidden="true"/><strong>{tool}</strong><span>{text}</span><small>Open the free tool <ArrowUpRight size={15}/></small>
        </Link>)}</div>
      </section>

      <section className="hv-section hv-wrap" aria-labelledby="nr-faq"><div className="faq-page nv-calc-faq">
        <h2 id="nr-faq">Common <em>questions.</em></h2>
        {faqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>
    </main>
    <SiteFooter/>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(product)}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(faqPage(faqs))}/>
  </></LocalizedContent>;
}
