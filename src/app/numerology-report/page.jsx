import Link from 'next/link';
import {ArrowUpRight, Check, Grid3x3, Orbit} from 'lucide-react';
import LocalizedContent from '../../i18n/LocalizedContent';
import Breadcrumbs from '../../components/Breadcrumbs';
import {SiteFooter} from '../../components/SiteChrome';
import Price from '../../components/Price';
import ReportOrder from '../../components/ReportOrder';
import {REPORT_CHAPTERS, REPORT_PARTS} from '../../components/report/ReportDocument';
import {reportOffer} from '../../data/offers';
import {pageMetadata, reportAnswer, reportFaqs} from '../../data/seo';
import {faqPage, ids} from '../../lib/schema';
import {absoluteUrl, siteUrl, jsonLdHtml} from '../../lib/site';

export const metadata = pageMetadata('/numerology-report');

/**
 * The complete numerology report, sold on its own page: visitors can pay straight away instead of going through a
 * free calculator first. What the report contains comes from the report itself (REPORT_PARTS / REPORT_CHAPTERS), and
 * the price from reportOffer, so this page never disagrees with the PDF or the checkout.
 */
const tools = [
  {href: '/numerology-calculator', icon: Grid3x3, title: 'Free Lo Shu grid calculator', text: 'Your Lo Shu grid, Kua number, planes and yogs, name number and phone compatibility.'},
  {href: '/vedic-numerology-calculator', icon: Orbit, title: 'Free Vedic numerology calculator', text: 'Your Vedic numerology kundli, planetary numbers, name number and phone compatibility.'},
];

export default function NumerologyReportPage() {
  const product = {
    '@context': 'https://schema.org', '@type': 'Product', name: reportOffer.name, description: reportAnswer, url: `${siteUrl}/numerology-report`, image: absoluteUrl(reportOffer.image),
    brand: {'@id': ids.business}, category: 'Numerology report (PDF)',
    offers: [['INR', reportOffer.pricePaise], ['USD', reportOffer.priceUsdCents]].map(([priceCurrency, minor]) => ({'@type': 'Offer', price: minor / 100, priceCurrency, availability: 'https://schema.org/InStock', url: `${siteUrl}/numerology-report#order`})),
  };
  return <LocalizedContent><>
    <main id="main" className="hv nv-report-page">
      <section className="hv-section hv-cream"><div className="hv-wrap">
        <Breadcrumbs className="breadcrumbs hv-crumbs" items={[['Complete numerology report', '/numerology-report']]}/>
        <div className="hv-head">
          <div><span className="hv-eyebrow">Complete numerology report · PDF</span><h1 className="nv-calc-title">Your complete <em>numerology report.</em></h1></div>
          <div className="hv-head__aside"><p>{reportAnswer}</p></div>
        </div>
        <div className="nr-buy">
          <div className="nr-buy__price"><strong><Price offer={reportOffer}/></strong><span>One-time payment · PDF in English and Hindi</span></div>
          <ul className="nr-buy__facts">{reportOffer.inclusions.map((item) => <li key={item}><Check size={16} aria-hidden="true"/>{item}</li>)}</ul>
          <a className="hv-button hv-button--gold" href="#order">Get my report <ArrowUpRight size={18}/></a>
        </div>
      </div></section>

      <section className="hv-section hv-wrap" id="order" aria-labelledby="nr-order">
        <span className="hv-eyebrow">Step 1 of 2</span>
        <h2 id="nr-order">Your details, <em>then payment.</em></h2>
        <p className="nr-note">The report is built from these four details. Next, add your WhatsApp number and pay; the PDF opens as soon as the payment is confirmed.</p>
        <ReportOrder readingHref="/consultations/personal-numerology-blueprint"/>
      </section>

      <section className="hv-section hv-tint" aria-labelledby="nr-inside"><div className="hv-wrap">
        <span className="hv-eyebrow">What you get</span>
        <h2 id="nr-inside">{`${REPORT_CHAPTERS.length} chapters,`} <em>in three parts.</em></h2>
        <div className="nr-parts">{REPORT_PARTS.map((part) => <div key={part.title} className="nr-part">
          <h3>{part.title}</h3>
          <ol start={part.chapters[0]}>{part.chapters.map((n) => <li key={n}>{REPORT_CHAPTERS[n - 1]}</li>)}</ol>
        </div>)}</div>
      </div></section>

      <section className="hv-section hv-wrap" aria-labelledby="nr-free">
        <span className="hv-eyebrow">Try it free first</span>
        <h2 id="nr-free">Start with the <em>free tools.</em></h2>
        <p className="nr-note">Both calculators are free and show your basic numbers straight away. The report adds the full reading, remedies, timing and an action plan.</p>
        <div className="nr-tools">{tools.map(({href, icon: Icon, title, text}) => <Link key={href} href={href} className="nr-tool">
          <Icon size={26} aria-hidden="true"/><strong>{title}</strong><span>{text}</span><small>Open the free tool <ArrowUpRight size={15}/></small>
        </Link>)}</div>
      </section>

      <section className="hv-section hv-wrap" aria-labelledby="nr-faq"><div className="faq-page nv-calc-faq">
        <h2 id="nr-faq">Common <em>questions.</em></h2>
        {reportFaqs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </div></section>
    </main>
    <SiteFooter/>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(product)}/>
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(faqPage(reportFaqs))}/>
  </></LocalizedContent>;
}
