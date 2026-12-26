'use client';
import LocalizedContent from '../../i18n/LocalizedContent';

import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight, FileText, Lock, ShieldCheck} from 'lucide-react';
import Price from '../Price';
import PromoBadge from '../PromoBadge';
import ReportRecovery from '../ReportRecovery';
import CouponBox from '../CouponBox';
import ReportButtons from '../ReportButtons';
import {reportOfferFor} from '../../data/offers';
import {money} from '../../lib/saleMath';
import {track} from '../../lib/analytics';
import {reportStyles} from '../../lib/reportStyles';
import {useCurrency} from '../../lib/useCurrency';
import {rememberReport, savedReports} from '../../lib/reportPasses';
import {partnerDobProblem} from '../../lib/report/access-rules';

/**
 * The payment box of every report on sale (kind: reportOffers in data/offers.ts, which also has the price). The visitor pays in Razorpay's window; the server verifies the payment and issues a
 * pass, and the PDF opens in a new tab (app/api/report/*, pages/api/report/pdf.js) where it can be read and
 * downloaded. The pass is kept in this browser so the report can be reopened, in either language, without paying again.
 */
const keyFor = (kind, i) => [...(kind === 'complete' ? [] : [kind]), i.dob, i.gender, i.name.toLowerCase(), i.phone, i.partnerDob, i.relationshipStatus, ...(i.otherNames || []), ...(i.otherPhones || [])].join('|');
/** Reports with a chapter on relationships: a second birth date can be compared, and the status chooses the chapter's focus. */
const WITH_PARTNER = ['complete', 'year-2027'];
const loadRazorpay = () => window.Razorpay ? Promise.resolve() : new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.onload = resolve;
  script.onerror = () => reject(new Error('Could not load the payment window. Check your connection and try again.'));
  document.body.appendChild(script);
});
const INCLUDED = ['19 chapters in a PDF, in English and Hindi', 'Lo Shu and Vedic grids, name and phone numbers', 'Every missing number with its remedies', 'Your Maha Dasha, six years ahead and an action plan', 'A clickable contents page'];

// Wording that depends on where the details came from: a free calculator, or the order form on /numerology-report.
const FROM = {
  calculator: {
    uses: 'Your report uses the name and phone number from your calculation above.',
    missing: 'Enter your name and phone number in the calculator above, then choose Show my numbers.',
    change: 'To change the name, date of birth or phone, edit the calculator above and choose Show my numbers again.',
  },
  order: {
    uses: 'Your report uses the details you entered above.',
    change: 'To change anything, edit your details above and choose Continue to payment again.',
  },
};

/** details: {name, phone, dob, gender}, and the other spellings or numbers a name or mobile report compares. */
export default function FullReportGenerator({kind = 'complete', details, readingHref, from = 'calculator'}) {
  const copy = FROM[from];
  const offer = reportOfferFor(kind), withPartner = WITH_PARTNER.includes(kind);
  const currency = useCurrency();
  const {name, phone} = details;
  const others = [...(details.otherNames || []), ...(details.otherPhones || [])];
  const complete = Boolean(name && (phone || kind === 'name'));
  const [partnerDob, setPartnerDob] = useState('');
  const [relationshipStatus, setRelationshipStatus] = useState('unspecified');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [updates, setUpdates] = useState(false);
  const [coupon, setCoupon] = useState(null);
  const whatsappOk = /^\+?[0-9 ]{10,15}$/.test(whatsapp.trim());
  const partnerProblem = partnerDobProblem(partnerDob);
  const fmt = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {day: 'numeric', month: 'long', year: 'numeric'});
  const [pass, setPass] = useState(null);
  const [status, setStatus] = useState({state: 'idle', message: ''});
  const now = new Date();
  const maxDob = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const inputs = {...details, ...(withPartner && {partnerDob, relationshipStatus})};
  const key = keyFor(kind, inputs);
  useEffect(() => { setPass(savedReports()[key] || null); }, [key]);
  // Visitor counts: this box appears once the visitor's details are in.
  useEffect(() => { track('report', 'details', offer.id); }, [offer.id]);

  // Visitors abroad: PayPal buttons (and Razorpay in dollars only once it is enabled for international cards).
  const [abroad, setAbroad] = useState(null);
  const paypalBox = useRef(null);
  const latest = useRef({});
  latest.current = {inputs, email, whatsapp: whatsapp.trim(), updates, ready: Boolean(complete && whatsappOk && !partnerProblem)};
  useEffect(() => {
    if (currency !== 'USD') return;
    fetch('/api/report/paypal/order').then((r) => r.json()).then(setAbroad).catch(() => setAbroad({paypal: null, razorpayUsd: false}));
  }, [currency]);
  useEffect(() => {
    if (pass || currency !== 'USD' || !abroad?.paypal || !paypalBox.current) return;
    let buttons;
    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(abroad.paypal.clientId)}&currency=USD&intent=capture&components=buttons`;
    const load = window.paypal ? Promise.resolve() : new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load PayPal.')); document.body.appendChild(s); });
    let binding = '';
    load.then(() => {
      if (!paypalBox.current) return;
      buttons = window.paypal.Buttons({
        style: {layout: 'vertical', shape: 'pill', label: 'pay'},
        onClick: (_d, actions) => {
          if (latest.current.ready) return actions.resolve();
          setStatus({state: 'error', message: 'Please enter your details and your WhatsApp number first.'});
          return actions.reject();
        },
        createOrder: async () => {
          const v = latest.current;
          const res = await fetch('/api/report/paypal/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({kind, ...v.inputs, email: v.email, whatsapp: v.whatsapp, updates: v.updates})});
          const order = await res.json();
          if (!res.ok) { setStatus({state: 'error', message: order.error || 'Could not start the payment.'}); throw new Error(order.error); }
          binding = order.binding;
          track('report', 'pay', offer.id);
          return order.orderId;
        },
        onApprove: async ({orderID}) => {
          const v = latest.current;
          setStatus({state: 'busy', message: 'Confirming your payment…'});
          const check = await fetch('/api/report/paypal/capture', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({orderId: orderID, binding, kind, inputs: v.inputs, email: v.email, whatsapp: v.whatsapp, updates: v.updates})}).then((r) => r.json()).catch(() => ({}));
          if (!check.pass) { setStatus({state: 'error', message: check.error || `We could not confirm the payment. Contact us with PayPal order ${orderID} and we will send your report.`}); return; }
          const value = {pass: check.pass, paymentId: check.paymentId};
          rememberReport(value, keyFor(kind, v.inputs)); setPass(value); track('report', 'paid', offer.id);
          setStatus({state: 'done', message: 'Payment received. Your report is ready: open it below in English or Hindi.'});
        },
        onCancel: () => setStatus({state: 'idle', message: 'Payment window closed. You can try again whenever you are ready.'}),
        onError: () => setStatus((s) => (s.state === 'error' ? s : {state: 'error', message: 'PayPal could not complete the payment. No money was taken; please try again.'})),
      });
      buttons.render(paypalBox.current);
    }).catch((e) => setStatus({state: 'error', message: e.message}));
    return () => { try { buttons?.close(); } catch {} };
  }, [pass, currency, abroad?.paypal?.clientId]); // eslint-disable-line react-hooks/exhaustive-deps
  const razorpayHere = currency !== 'USD' || abroad?.razorpayUsd;

  async function pay(event) {
    event.preventDefault();
    if (!complete) return;
    setStatus({state: 'busy', message: 'Opening secure payment…'});
    try {
      await loadRazorpay();
      const res = await fetch('/api/report/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({kind, ...inputs, email, whatsapp: whatsapp.trim(), updates, couponCode: coupon?.code})});
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || 'Could not start the payment.');
      const rzp = new window.Razorpay({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
        name: 'NumericcVaastu', description: offer.name, image: '/images/logo-nv.png',
        prefill: {name, email, contact: whatsapp.replace(/\s/g, '')}, theme: {color: '#4a1f7a'},
        modal: {ondismiss: () => setStatus({state: 'idle', message: 'Payment window closed. You can try again whenever you are ready.'})},
        handler: async (payment) => {
          setStatus({state: 'busy', message: 'Confirming your payment…'});
          const check = await fetch('/api/report/access', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...payment, binding: order.binding, currency: order.currency, kind, inputs})}).then((r) => r.json()).catch(() => ({}));
          if (!check.pass) { setStatus({state: 'error', message: check.error || `We could not confirm the payment. Contact us with payment ID ${payment.razorpay_payment_id} and we will send your report.`}); return; }
          const value = {pass: check.pass, paymentId: check.paymentId};
          rememberReport(value, key); setPass(value); track('report', 'paid', offer.id);
          setStatus({state: 'done', message: 'Payment received. Your report is ready: open it below in English or Hindi.'});
        },
      });
      rzp.on('payment.failed', (e) => setStatus({state: 'error', message: `Payment failed: ${e.error?.description || 'please try again or use another method.'} If money was deducted, the bank either confirms the payment or refunds it automatically within 3 days. If it is confirmed, open numericcvaastu.com/my-report with the payment ID from Razorpay’s SMS or email.`}));
      rzp.open();
      track('report', 'pay', offer.id);
      setStatus({state: 'idle', message: ''});
    } catch (error) {
      setStatus({state: 'error', message: error.message});
    }
  }

  return <LocalizedContent><section className="fr-generator" id="full-report" aria-labelledby="r-full">
    <style>{reportStyles}</style>
    {from === 'order' ? <>
      <span className="hv-eyebrow">Step 2 of 2</span>
      <h3 id="r-full">Your WhatsApp number, <em>then pay.</em></h3>
    </> : <>
      <span className="hv-eyebrow">Complete numerology report · PDF</span>
      <h3 id="r-full">Your complete report, <em>in one PDF.</em></h3>
      <p>Both methods in one personal report: Lo Shu and Vedic readings, name and phone analysis, strengths, career and relationship themes, your Maha Dasha, six years ahead, remedies for every missing number and a 7, 30 and 90-day action plan.</p>
      <ul className="fr-included">{INCLUDED.map((item) => <li key={item}><FileText size={16} aria-hidden="true"/>{item}</li>)}</ul>
    </>}
    {pass ? <div className="fr-ready" role="status">
      <p><b>Your report is ready.</b> It opens in a new tab, where you can read it and download the PDF.</p>
      <ReportButtons pass={pass.pass} item={offer.id}/>
      {pass.paymentId.startsWith('pay_')
        ? <p className="fr-status">Payment ID: <span translate="no">{pass.paymentId}</span>. Razorpay also sends it to you by SMS or email. With this ID and your phone number you can open the report on any device at <a href="/my-report">numericcvaastu.com/my-report</a>.</p>
        : <p className="fr-status">PayPal payment ID: <span translate="no">{pass.paymentId}</span>. This browser keeps your report. To open it on another device, download the PDF, or send us this ID on WhatsApp.</p>}
    </div> : <form onSubmit={pay}>
      <p>{complete ? copy.uses : copy.missing}</p>
      {withPartner && <>
      <label htmlFor="nv-relationship-status">Your relationship context <span>(optional)</span></label>
      <select id="nv-relationship-status" value={relationshipStatus} onChange={(e) => setRelationshipStatus(e.target.value)} aria-describedby="nv-relationship-hint"><option value="unspecified">Show both possibilities</option><option value="single">Single · open to a connection</option><option value="developing">Getting to know someone</option><option value="committed">In a committed relationship</option></select>
      <small id="nv-relationship-hint">Chooses the focus of your love-life chapter.</small>
      <label htmlFor="nv-partner-dob">Second person’s date of birth <span>(optional)</span></label>
      <div className="fr-date-row"><input id="nv-partner-dob" type="date" min="1900-01-01" max={maxDob} value={partnerDob} onChange={(e) => setPartnerDob(e.target.value)} aria-describedby="nv-partner-hint" aria-invalid={partnerProblem ? 'true' : undefined}/>{partnerDob && <button type="button" className="hv-link" onClick={() => setPartnerDob('')}>Clear</button>}</div>
      {partnerProblem && <p className="fr-error" role="alert">{partnerProblem}</p>}
      <small id="nv-partner-hint">Add a partner’s date for a two-person number comparison.</small>
      </>}
      <label htmlFor="nv-report-whatsapp">Your WhatsApp number</label>
      <input id="nv-report-whatsapp" type="tel" inputMode="tel" autoComplete="tel" required placeholder="+91 98xxxxxxxx" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} aria-describedby="nv-report-whatsapp-hint"/>
      <small id="nv-report-whatsapp-hint">So we can send you the report or help if anything goes wrong. {phone && <span>The phone number analysed above can be anyone’s; this one is yours.</span>}</small>
      <label htmlFor="nv-report-email">Email for your receipt <span>(optional)</span></label>
      <input id="nv-report-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}/>
      <label className="co-agree fr-consent"><input type="checkbox" checked={updates} onChange={(e) => setUpdates(e.target.checked)}/> <span>Send me new courses, sessions and offers on WhatsApp or email <span>(optional)</span></span></label>
      {complete && <div className="fr-review"><p><b>Please check before paying.</b> Your report will be made for:</p><dl>
        <div><dt>Name</dt><dd translate="no">{name}</dd></div>
        <div><dt>Date of birth</dt><dd>{fmt(inputs.dob)}</dd></div>
        {phone && <div><dt>Phone number analysed</dt><dd translate="no">{phone}</dd></div>}
        {others.length > 0 && <div><dt>Compared with</dt><dd translate="no">{others.join(', ')}</dd></div>}
        {withPartner && <div><dt>Second person</dt><dd>{partnerDob && !partnerProblem ? <>Born {fmt(partnerDob)}</> : 'None'}</dd></div>}
      </dl><small>{copy.change}</small></div>}
      {razorpayHere && <CouponBox offerId={offer.id} phone={whatsapp} applied={coupon} onChange={setCoupon}/>}
      {!coupon && <p className="fr-price"><PromoBadge offer={offer}/><b><Price offer={offer}/></b> · one-time payment</p>}
      {currency === 'USD' && abroad?.paypal && <div className="fr-paypal" ref={paypalBox} aria-label="Pay with PayPal"/>}
      {currency === 'USD' && abroad && !abroad.paypal && !abroad.razorpayUsd && <p className="fr-status">Online payment from outside India is being set up. Message us on WhatsApp to get your report.</p>}
      {razorpayHere && <button className="hv-button hv-button--gold" type="submit" disabled={!complete || !whatsappOk || !!partnerProblem || status.state === 'busy'}><Lock size={18}/> {status.state === 'busy' ? 'Please wait…' : coupon ? `Pay ${coupon.total} and get my report` : `Pay ${money(currency === 'USD' ? offer.priceUsdCents : offer.pricePaise, currency === 'USD' ? 'USD' : 'INR')} and get my report`}</button>}
      <p className="fr-status"><ShieldCheck size={16} aria-hidden="true"/> {razorpayHere ? 'Secure payment by Razorpay. Your report opens straight after payment.' : 'Secure payment by PayPal. Your report opens straight after payment.'}</p>
    </form>}
    {status.message && <p className={status.state === 'error' ? 'fr-error' : 'fr-status'} role={status.state === 'error' ? 'alert' : 'status'}>{status.message}</p>}
    {!pass && <details className="fr-recover-box"><summary>Already paid? Get your report</summary><ReportRecovery compact/></details>}
    <Link className="hv-link" href={readingHref}>Prefer a personal reading? Book a session with Adarshh <ArrowUpRight size={16}/></Link>
  </section></LocalizedContent>;
}
