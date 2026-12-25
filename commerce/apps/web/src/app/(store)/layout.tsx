import {DELIVERY_TIME} from '@sc/contracts';
import {Manrope, Noto_Serif_Display} from 'next/font/google';
import {loadCategories} from '@/lib/catalogue';
import {apiGet} from '@/lib/server-api';
import {Header} from '@/components/store/Header';
import {Footer} from '@/components/store/Footer';
import {CouponCapture} from '@/components/store/CouponCapture';
import {CartDrawer} from '@/components/store/CartDrawer';
import {navFor} from '@/components/store/nav';
import {Ticker, type Offer} from '@/components/store/Ticker';
import {Renovation} from '@/components/store/Renovation';
import './store.css';
import {VisitTracker} from '@/components/store/VisitTracker';

const display = Noto_Serif_Display({subsets: ['latin'], weight: ['500', '600'], variable: '--font-display', display: 'swap'});
/** The same text face as numericcvaastu.com. */
const body = Manrope({subsets: ['latin'], variable: '--font-body', display: 'swap'});

/** Standing lines in the offers bar, between the advertised codes. */
const MESSAGES = [`Delivery included across India, in ${DELIVERY_TIME}`, 'Guided by Adarshh Panndey · numerology and Vaastu'];

export default async function StoreLayout({children}: {children: React.ReactNode}) {
  // Until the shop is ready (set STORE_OPEN=true on the shop app), every shop page shows the renovation notice.
  if (process.env.STORE_OPEN !== 'true') return <div className={`cs ${display.variable} ${body.variable}`}><Renovation /></div>;
  const [offerRes, campaignRes, categories] = await Promise.all([
    apiGet<Offer[]>('/offers', {revalidate: 60, tags: ['catalogue', 'campaign']}),
    apiGet<{name: string; endsAt: string; theme: {bannerText?: string; showCountdown?: boolean}}[]>('/campaigns/active', {revalidate: 60, tags: ['campaign']}),
    loadCategories(),
  ]);
  const nav = navFor(categories);
  const offers = offerRes?.data ?? [];
  // A running sale (back office → Sales & festive themes) leads the bar with its banner text and end date.
  const sales = (campaignRes?.data ?? []).filter((c) => c.theme?.bannerText).map((c) => `${c.theme.bannerText}${c.theme.showCountdown ? ` · ends ${new Date(c.endsAt).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata'})}` : ''}`);
  return (
    <div className={`cs ${display.variable} ${body.variable}`}>
      <CouponCapture />
      <Ticker offers={offers} messages={MESSAGES} lead={sales} />
      <Header nav={nav} />
      <main id="content">{children}</main>
      <Footer nav={nav} />
      <CartDrawer />
      <VisitTracker />
    </div>
  );
}
