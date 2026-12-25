'use client';
import {createContext, useContext, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Plus} from 'lucide-react';
import LocalizedContent from '../i18n/LocalizedContent';
import {useLocale} from '../i18n/LocaleProvider';
import {money} from '../lib/saleMath';
import CouponBox from './CouponBox';
import SaleEnds from './SaleEnds';

/**
 * What is being bought at checkout: the coupon and the add-on (order bump), shared by the order summary (price and
 * coupon) and the checkout steps (the add-on, and the order itself). The totals here are for display: the server
 * prices the offer, coupon and add-on again when the order is made.
 */
const OrderContext = createContext(null);
export function CheckoutOrderProvider({offer, bump, currency, children}) {
  const [coupon, setCoupon] = useState(null);
  const [phone, setPhone] = useState('');
  // The report's details once the buyer ticks the add-on; null while it is not wanted.
  const [report, setReport] = useState(null);
  const total = money((coupon?.totalMinor ?? offer.priceMinor) + (report ? bump.priceMinor : 0), currency);
  return <OrderContext.Provider value={{coupon, setCoupon, phone, setPhone, bump, report, setReport, total}}>{children}</OrderContext.Provider>;
}
export const useCheckoutOrder = () => useContext(OrderContext);

/**
 * The order summary's sum, one amount per line: price, minus the sale, minus the coupon, plus the add-on, equals the
 * amount payable; then what the buyer saves. The empty coupon box sits below, so it never interrupts the sum.
 */
export function SummaryPrice({offer, catalogOffer, currency, couponEnabled}) {
  const {coupon, setCoupon, phone, bump, report, total} = useCheckoutOrder();
  const router = useRouter();
  const saved = offer.listMinor - (coupon?.totalMinor ?? offer.priceMinor);
  const couponBox = couponEnabled && <CouponBox offerId={offer.id} phone={phone} applied={coupon} onChange={setCoupon} compact/>;
  return <LocalizedContent><>
    {(saved > 0 || report) && <div className="co-summary__line"><span>Price</span><b translate="no">{money(offer.listMinor, currency)}</b></div>}
    {offer.sale && <div className="co-summary__line is-saving"><span>{offer.sale.name}</span><b translate="no">−{offer.sale.discountLabel}</b></div>}
    {coupon && couponBox}
    {report && <div className="co-summary__line"><span><Plus size={14} aria-hidden="true"/> {bump.name}</span><b translate="no">{bump.priceLabel}</b></div>}
    <div className="co-summary__total"><span>Amount payable</span><strong translate="no" aria-live="polite">{total}</strong></div>
    {saved > 0 && <p className="co-summary__saved"><span>You save</span> <b translate="no">{money(saved, currency)}</b></p>}
    {/* When the sale ends while this page is open, the price is fetched again so it matches what is charged. */}
    <SaleEnds offer={catalogOffer} onEnd={() => { setCoupon(null); router.refresh(); }}/>
    {!coupon && couponBox}
  </></LocalizedContent>;
}

/** The national number the report reads: +91 is dropped; another country's code is left for the buyer to leave out. */
const nationalNumber = (phone = '') => {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return phone.trim().startsWith('+') ? '' : digits;
};

/** The add-on offer above the pay button. Never ticked in advance; its details start from the booking's answers. */
export function BumpOffer({values}) {
  const {bump, report, setReport} = useCheckoutOrder();
  const {t} = useLocale();
  const toggle = (on) => setReport(on ? {name: values.fullName || values.name || '', dob: values.dob || '', gender: {Female: 'female', Male: 'male'}[values.gender] || '', phone: nationalNumber(values.phone)} : null);
  const field = (name) => ({id: `co-bump-${name}`, value: report[name], onChange: (e) => setReport({...report, [name]: e.target.value})});
  return <LocalizedContent><section className={report ? 'co-bump is-on' : 'co-bump'} aria-labelledby="co-bump-title">
    <p className="co-bump__tag">Add to your booking</p>
    <label className="co-bump__head">
      <input type="checkbox" checked={Boolean(report)} onChange={(e) => toggle(e.target.checked)}/>
      <span id="co-bump-title">Yes, add my Complete Numerology Report</span>
      <span className="co-bump__price" translate="no">{bump.wasLabel && <s>{bump.wasLabel}</s>} {bump.priceLabel}</span>
    </label>
    <p>A 19-chapter personal PDF in English and Hindi: your grids, name and phone numbers, missing numbers with remedies, and six years ahead. It is ready as soon as your payment is confirmed.</p>
    {report && <>
      <p className="co-bump__who"><b>Who is the report for?</b> Please check these details.</p>
      <div className="co-grid">
        <div className="co-field is-half"><label htmlFor="co-bump-name">Full name</label><input {...field('name')} type="text" maxLength={80} placeholder={t('e.g. Priya Sharma')}/><small>Use English letters.</small></div>
        <div className="co-field is-half"><label htmlFor="co-bump-dob">Date of birth</label><input {...field('dob')} type="date" min="1900-01-01" max={new Date().toISOString().slice(0, 10)}/></div>
        <div className="co-field is-half"><label htmlFor="co-bump-phone">Phone number to read</label><input {...field('phone')} type="tel" maxLength={20} placeholder="9876543210"/><small>Without the country code.</small></div>
        <div className="co-field is-half"><label htmlFor="co-bump-gender">Gender <span>(for Kua number)</span></label><select {...field('gender')}><option value="">Skip Kua</option><option value="female">Female</option><option value="male">Male</option></select></div>
      </div>
    </>}
  </section></LocalizedContent>;
}
