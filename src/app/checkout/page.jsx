
import LocalizedContent from '../../i18n/LocalizedContent';
import Link from 'next/link';
import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {Check, Clock, ShieldCheck} from 'lucide-react';
import {SiteFooter} from '../../components/SiteChrome';
import CheckoutFlow from '../../components/CheckoutFlow';
import {CheckoutOrderProvider, SummaryPrice} from '../../components/CheckoutOrder';
import {offerCatalog, reportOffer, bumpFor, formatPrice, getPrice, promoFor} from '../../data/offers';
import {getWebsiteSales} from '../../lib/sale';
import {bestSale, money} from '../../lib/saleMath';
import {intakeFor, sessionFields} from '../../data/intake';
import {googleReviews} from '../../data/content';
import {priceToday} from '../../lib/orderBump';
import {contact} from '../../data/contact';
import {onlinePayment} from '../../lib/razorpay';
import {paypalPayment} from '../../lib/paypal';
import {requestCurrency} from '../../lib/currency';

export const metadata = {title: 'Checkout | NumericcVaastu', robots: {index: false, follow: false}};

/** The add-on as the browser shows it. Struck out: what the report costs on its own today, or its own promotion's price when there is no saving. */
function bumpProps(offer, currency, amountMinor, aloneMinor) {
  const promo = promoFor(offer);
  const was = amountMinor < aloneMinor ? aloneMinor : currency === 'USD' ? promo?.wasUsdCents : promo?.wasPaise;
  return {name: offer.name, priceMinor: amountMinor, priceLabel: money(amountMinor, currency), wasLabel: was ? money(was, currency) : null};
}

export default async function Page({searchParams}) {
  const {offer: id} = await searchParams;
  const found = offerCatalog.offers.find((o) => o.id === id && o.active);
  if (!found) notFound();
  // Rupees in India, dollars elsewhere; decided on the server so the amount shown is the amount charged.
  const currency = requestCurrency(await headers());
  // A running sale is shown here exactly as it will be charged (same arithmetic as the payment route).
  const sales = await getWebsiteSales();
  const sale = bestSale(sales, found, getPrice(found, currency), currency);
  const offer = {id: found.id, kind: found.kind, name: found.name, summary: found.summary, priceMinor: sale ? sale.finalMinor : getPrice(found, currency), priceLabel: sale ? money(sale.finalMinor, currency) : formatPrice(found, undefined, currency), listMinor: getPrice(found, currency), sale: sale ? {name: sale.sale.name, discountLabel: money(sale.discountMinor, currency)} : null, inclusions: found.inclusions, href: `/${found.kind === 'course' ? 'courses' : 'consultations'}/${found.slug}`};
  const payment = {currency, razorpay: onlinePayment(found, currency), paypal: currency === 'USD' ? paypalPayment(found) : null};
  // The add-on is sold only with online payment: it is delivered the moment the payment is confirmed.
  const extra = payment.razorpay.enabled || payment.paypal?.enabled ? bumpFor(found) : null;
  const bump = extra ? bumpProps(extra, currency, priceToday(extra, currency, sales).amountMinor, priceToday(reportOffer, currency, sales).amountMinor) : null;
  const review = found.kind === 'consultation' ? googleReviews.find((r) => !r.partial) : null;
  return <LocalizedContent><>
    <main id="main" className="hv co-page">
      <CheckoutOrderProvider offer={offer} bump={bump} currency={currency}><div className="hv-wrap co-layout">
        <div>
          <p className="co-crumb"><Link href={offer.href}>{offer.kind === 'course' ? 'Course' : 'Consultation'}</Link> / Checkout</p>
          <CheckoutFlow offer={offer} intake={intakeFor(found)} sessionFields={sessionFields(found.id)} payment={payment} review={review} whatsapp={contact.whatsapp} termsHref={{terms: '/terms-and-conditions', refund: '/refund-policy', disclaimer: '/disclaimer'}}/>
        </div>
        <aside className="co-summary" aria-label="Order summary">
          <span className="hv-eyebrow">{offer.kind === 'course' ? 'Your course' : 'Your consultation'}</span>
          <h2>{offer.name}</h2>
          <p>{offer.summary}</p>
          <ul>{offer.inclusions.slice(0, 5).map((i) => <li key={i}><Check size={16}/>{i}</li>)}</ul>
          {/* Coupons are priced in rupees through Razorpay, so the box shows where Razorpay takes the payment. */}
          <SummaryPrice offer={offer} catalogOffer={found} currency={currency} couponEnabled={payment.razorpay.enabled}/>
          <p className="co-summary__fine">{found.priceVerified ? 'Fee confirmed by NumericcVaastu.' : offerCatalog.priceNote}</p>
          <ul className="co-summary__next">
            <li><Clock size={16}/>{offer.kind === 'course' ? 'The team shares batch dates and access.' : 'The team confirms your slot on WhatsApp.'}</li>
            <li><ShieldCheck size={16}/>Your details are shared only with Adarshh and his team.</li>
          </ul>
        </aside>
      </div></CheckoutOrderProvider>
    </main>
    <SiteFooter/>
  </></LocalizedContent>;
}
