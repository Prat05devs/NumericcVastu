'use client';
import {BumpOffer, useCheckoutOrder} from './CheckoutOrder';
import ReviewCards from './ReviewCards';
import LocalizedContent from '../i18n/LocalizedContent';

import {useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {ArrowLeft, ArrowRight, Check, CreditCard, Lock, Pencil, ShieldCheck} from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import {whatsappUrl} from '../lib/whatsapp';
import {track} from '../lib/analytics';
import {rememberReport} from '../lib/reportPasses';

const stepsFor = (kind) => ['Your details', kind === 'course' ? 'Enrolment details' : 'Session details', 'Review & pay'];
const today = () => new Date().toISOString().slice(0, 10);
const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);
const fmtDate = (iso) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'}) : '');
const show = (f, v) => (f.type === 'date' ? fmtDate(v) : v);

function Field({f, value, onChange}) {
  if (f.type === 'heading') return <LocalizedContent><h4 className="co-subhead">{f.label}</h4></LocalizedContent>;
  if (f.type === 'note') return <LocalizedContent><p className="co-note">{f.label}</p></LocalizedContent>;
  const id = `co-${f.name}`;
  if (f.type === 'checkbox') return <LocalizedContent><div className="co-field co-check"><label className="co-agree"><input id={id} type="checkbox" checked={value === 'Yes'} onChange={(e) => onChange(f.name, e.target.checked ? 'Yes' : '')}/> <span>{f.label} <span>(optional)</span></span></label></div></LocalizedContent>;
  const common = {id, name: f.name, required: f.required, value: value || '', onChange: (e) => onChange(f.name, e.target.value)};
  return <LocalizedContent><div className={f.half ? 'co-field is-half' : 'co-field'}>
    <label htmlFor={id}>{f.label}{!f.required && f.type !== 'textarea' && !f.hint?.startsWith('Optional') && <span> (optional)</span>}</label>
    {f.type === 'select'
      ? <select {...common}><option value="" disabled>Choose</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
      : f.type === 'textarea'
        ? <textarea {...common} rows={3} maxLength={600} placeholder={f.placeholder}/>
        : <input {...common} type={f.type} placeholder={f.placeholder} maxLength={f.type === 'text' ? 120 : undefined}
          min={f.type === 'date' ? (f.future ? tomorrow() : '1900-01-01') : undefined} max={f.type === 'date' && !f.future ? (f.name === 'babyDob' ? undefined : today()) : undefined}/>}
    {f.hint && <small>{f.hint}</small>}
  </div></LocalizedContent>;
}

/**
 * Checkout: contact details, the session and reading details numerologists need, then review, add-on and payment.
 * Payment runs through Razorpay Standard Checkout: the server creates the order (price from the catalogue),
 * the visitor pays in Razorpay's window, and the server verifies the signature before confirming.
 * Visitors outside India pay in US dollars with PayPal (and by card through Razorpay once it accepts USD);
 * the PayPal order is created and captured on the server, which checks the amount before confirming.
 */
export default function CheckoutFlow({offer, intake, sessionFields, payment, review, whatsapp, termsHref}) {
  const STEPS = stepsFor(offer.kind);
  const storeKey = `nv-checkout-${offer.id}`;
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({});
  const [agreed, setAgreed] = useState(false);
  // The coupon, add-on and total (CheckoutOrder.jsx); the server prices them again when the order is made.
  const {coupon, setPhone, bump, report, total} = useCheckoutOrder();
  const itemName = report ? `${offer.name} + ${bump.name}` : offer.name;
  const [status, setStatus] = useState({state: 'idle', message: ''});
  const panel = useRef(null);
  const [ready, setReady] = useState(false);
  const {razorpay, paypal} = payment;
  const usd = payment.currency === 'USD';
  const paypalBox = useRef(null);
  // PayPal's buttons are rendered once, so their callbacks read the latest form state, and the price paid, from here.
  const latest = useRef({});

  // Keep a draft in this browser tab so a refresh or a back-click loses nothing.
  useEffect(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(storeKey) || 'null'); if (saved) setValues(saved); } catch {}
    setReady(true);
  }, [storeKey]);
  // Save only after the draft has been restored, so the empty first render never overwrites it.
  useEffect(() => { if (ready) try { sessionStorage.setItem(storeKey, JSON.stringify(values)); } catch {} }, [values, ready, storeKey]);
  // Visitor counts: which booking was started, and how far the visitor got (lib/analytics.js).
  const funnel = offer.kind === 'course' ? 'course' : 'consultation';
  const item = offer.href.split('/').pop();
  useEffect(() => { track(funnel, ['checkout', 'details', 'review'][step], item); }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // On step changes (not the first load), bring the new step into view and give it keyboard focus.
  const shownStep = useRef(0);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    panel.current?.focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, [step]);

  const set = (name, v) => setValues((s) => ({...s, [name]: v}));
  // The coupon check uses the number to enforce "once per customer".
  useEffect(() => { setPhone((values.phone || '').trim()); }, [values.phone, setPhone]);
  const contactFields = [
    {name: 'name', label: 'Your name', type: 'text', required: true, half: true, placeholder: 'Full name'},
    {name: 'phone', label: 'Your WhatsApp number', type: 'tel', required: true, half: true, placeholder: '+91 98xxxxxxxx', hint: 'So the team can reach you. Booking for someone else? Give your own number here; their details come in the next step.'},
    {name: 'email', label: 'Email', type: 'email', required: true, half: true, placeholder: 'For your receipt'},
    {name: 'city', label: 'City', type: 'text', required: true, half: true, placeholder: 'e.g. Delhi'},
  ];
  // Optional, recorded with the booking: the client may contact only people who agreed about new offers.
  const consentField = {name: 'updates', label: 'Send me new courses, sessions and offers on WhatsApp or email', type: 'checkbox'};
  const stepFields = [[...contactFields, consentField], offer.kind === 'consultation' ? [{name: 'sessionHeading', type: 'heading', label: 'Your session'}, ...sessionFields, {name: 'readingHeading', type: 'heading', label: intake.title}, ...intake.fields] : intake.fields, []];
  const allFields = [...stepFields[0], ...stepFields[1]].filter((f) => f.type !== 'heading' && f.type !== 'note');
  const details = useMemo(() => Object.fromEntries(allFields.filter((f) => !contactFields.some((c) => c.name === f.name) && values[f.name]).map((f) => [f.name, show(f, values[f.name])])), [values]); // eslint-disable-line react-hooks/exhaustive-deps

  latest.current = {values, details, agreed, report, reportProblem: reportProblem(), done};

  /** What is missing from the add-on's details, if it was ticked. The server checks them fully. */
  function reportProblem() {
    return report && (!report.name.trim() || !report.dob || !report.phone.trim()) ? 'Please complete the name, date of birth and phone number for your report, or untick it.' : '';
  }

  function next(event) {
    event.preventDefault();
    if (step === 0 && !/^\+?[0-9 ]{10,15}$/.test((values.phone || '').trim())) { setStatus({state: 'error', message: 'Please enter a valid mobile number, for example +91 98765 43210.'}); return; }
    setStatus({state: 'idle', message: ''});
    setStep((s) => s + 1);
  }

  /**
   * The message the visitor sends Adarshh on WhatsApp. Plain text and WhatsApp *bold* only: emoji in pre-filled
   * wa.me messages often arrive as "�". The amount is what was actually paid (after any sale and coupon).
   */
  const summaryText = (paymentId) => {
    const line = (f) => `${f.label.replace(/\?$/, '').replace(/^Your (\w)/, (_, c) => c.toUpperCase())}: ${show(f, values[f.name])}`;
    const filled = (fields) => fields.filter((f) => f.type !== 'heading' && f.type !== 'note' && f.type !== 'checkbox' && !contactFields.some((c) => c.name === f.name) && values[f.name]);
    const lines = ['Namaste Adarshh ji,', ''];
    if (paymentId) lines.push(`I have booked the *${itemName}*.`, `Amount paid: ${total}${coupon?.code ? ` (coupon ${coupon.code})` : ''}`, `Payment ID: ${paymentId}`);
    else lines.push(`I would like to book the *${itemName}* (${total}).`);
    lines.push('', '*My details*', `Name: ${values.name}`, `WhatsApp: ${values.phone}`, `Email: ${values.email}`, `City: ${values.city}`);
    const session = filled(offer.kind === 'consultation' ? sessionFields : []);
    if (session.length) lines.push('', '*Session preference* (please confirm the final slot)', ...session.map(line));
    const reading = filled(intake.fields);
    if (reading.length) lines.push('', `*${intake.title.replace(/^Your (\w)/, (_, c) => c.toUpperCase())}*`, ...reading.map(line));
    lines.push('', 'Sent from numericcvaastu.com');
    return lines.join('\n');
  };

  function done({paymentId, orderId, verified, pass}) {
    if (pass) rememberReport({pass, paymentId});
    track(funnel, 'paid', item);
    try { sessionStorage.setItem('nv-last-booking', JSON.stringify({offer: itemName, kind: offer.kind, price: total, report: report ? {pass} : null, paymentId, orderId, verified, message: summaryText(paymentId)})); sessionStorage.removeItem(storeKey); } catch {}
    window.location.href = `/checkout/success?status=${verified ? 'paid' : 'check'}`;
  }

  // PayPal buttons for visitors paying in dollars, drawn when the review step opens.
  useEffect(() => {
    if (step !== 2 || !paypal?.enabled || !paypalBox.current) return;
    let buttons, ordered = {}, gone = false;
    const src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(paypal.clientId)}&currency=USD&intent=capture&components=buttons`;
    const load = window.paypal ? Promise.resolve() : new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load PayPal. Check your connection and try again.')); document.body.appendChild(s); });
    load.then(() => {
      if (gone) return;
      buttons = window.paypal.Buttons({
        style: {layout: 'vertical', shape: 'pill', color: 'gold', label: 'pay'},
        onClick: (_, actions) => {
          const problem = latest.current.reportProblem || (latest.current.agreed ? '' : 'Please accept the terms to continue.');
          if (!problem) return actions.resolve();
          setStatus({state: 'error', message: problem});
          return actions.reject();
        },
        createOrder: async () => {
          setStatus({state: 'idle', message: ''});
          const res = await fetch('/api/paypal/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({offerId: offer.id, report: latest.current.report})});
          const order = await res.json();
          if (!res.ok) { setStatus({state: 'error', message: order.error || 'Could not start the payment.'}); throw new Error(order.error); }
          // The report's details are fixed when the order is made; the capture must send the same ones.
          ordered = {report: latest.current.report, binding: order.binding};
          track(funnel, 'pay', item);
          return order.orderId;
        },
        onApprove: async ({orderID}) => {
          setStatus({state: 'busy', message: 'Confirming your payment…'});
          const {values: v, details: d} = latest.current;
          const r = await fetch('/api/paypal/capture', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({orderId: orderID, customer: {name: v.name, email: v.email, phone: v.phone, city: v.city}, details: d, ...ordered})}).then((x) => x.json()).catch(() => ({verified: false}));
          latest.current.done({paymentId: r.captureId || orderID, orderId: orderID, verified: r.verified, pass: r.pass});
        },
        onCancel: () => setStatus({state: 'idle', message: 'Payment window closed. Your details are saved; you can try again.'}),
        onError: () => setStatus((s) => (s.state === 'error' ? s : {state: 'error', message: 'PayPal could not complete the payment. No money was taken; please try again or use another method.'})),
      });
      buttons.render(paypalBox.current);
    }).catch((e) => setStatus({state: 'error', message: e.message}));
    return () => { gone = true; buttons?.close?.(); };
  }, [step, paypal?.enabled, paypal?.clientId, offer.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pay() {
    if (reportProblem()) { setStatus({state: 'error', message: reportProblem()}); return; }
    if (!agreed) { setStatus({state: 'error', message: 'Please accept the terms to continue.'}); return; }
    setStatus({state: 'busy', message: 'Opening secure payment…'});
    try {
      if (!window.Razorpay) await new Promise((resolve, reject) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = resolve; s.onerror = () => reject(new Error('Could not load Razorpay. Check your connection and try again.')); document.body.appendChild(s); });
      const res = await fetch('/api/checkout/order', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({offerId: offer.id, customer: {name: values.name, email: values.email, phone: values.phone, city: values.city}, details, report, couponCode: coupon?.code})});
      const order = await res.json();
      if (!res.ok) throw new Error(order.error || 'Could not start the payment.');
      const rzp = new window.Razorpay({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
        name: 'NumericcVaastu', description: itemName.slice(0, 255), image: '/images/logo-nv.png',
        prefill: {name: values.name, email: values.email, contact: values.phone.replace(/\s/g, '')},
        notes: {offer: offer.name}, theme: {color: '#4a1f7a'},
        modal: {ondismiss: () => setStatus({state: 'idle', message: 'Payment window closed. Your details are saved; you can try again.'})},
        handler: async (r) => {
          setStatus({state: 'busy', message: 'Confirming your payment…'});
          const v = await fetch('/api/checkout/verify', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({...r, report: Boolean(report)})}).then((x) => x.json()).catch(() => ({verified: false}));
          done({paymentId: r.razorpay_payment_id, orderId: r.razorpay_order_id, verified: v.verified, pass: v.pass});
        },
      });
      rzp.on('payment.failed', (e) => setStatus({state: 'error', message: `Payment failed: ${e.error?.description || 'please try again or use another method.'} No money was taken for a failed payment.`}));
      rzp.open();
      track(funnel, 'pay', item);
      setStatus({state: 'idle', message: ''});
    } catch (e) {
      setStatus({state: 'error', message: e.message});
    }
  }

  return <LocalizedContent><div className="co">
    <ol className="co-steps" aria-label="Checkout progress">
      {STEPS.map((label, i) => <li key={label} className={i === step ? 'is-current' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
        <button type="button" disabled={i >= step} onClick={() => setStep(i)}><span>{i < step ? <Check size={14}/> : i + 1}</span>{label}</button>
      </li>)}
    </ol>

    {step < 2 && <form className="co-panel" ref={panel} tabIndex={-1} onSubmit={next}>
      <h2>{step === 0 ? 'Your contact details' : offer.kind === 'consultation' ? 'Your session and reading details' : intake.title}</h2>
      {step === 1 && <p className="co-lede">{offer.kind === 'consultation' ? 'Adarshh prepares your reading from these details before you meet. They are shared only with him and his team.' : 'This helps Adarshh place you in the right batch.'}</p>}
      <div className="co-grid">{stepFields[step].map((f) => <Field key={f.name} f={f} value={values[f.name]} onChange={set}/>)}</div>
      {status.message && <p className={status.state === 'error' ? 'co-msg is-error' : 'co-msg'} role="status">{status.message}</p>}
      <div className="co-actions">
        {step > 0 ? <button type="button" className="hv-link" onClick={() => setStep(step - 1)}><ArrowLeft size={16}/> Back</button> : <Link className="hv-link" href={offer.href}><ArrowLeft size={16}/> Back to {offer.kind}</Link>}
        <button type="submit" className="hv-button">Continue <ArrowRight size={17}/></button>
      </div>
    </form>}

    {step === 2 && <div className="co-panel" ref={panel} tabIndex={-1}>
      <h2>Review your booking</h2>
      <div className="co-review">
        {[0, 1].map((s) => <section key={s}>
          <div className="co-review__head"><h3>{STEPS[s]}</h3><button type="button" onClick={() => setStep(s)}><Pencil size={14}/> Edit</button></div>
          <dl>{stepFields[s].filter((f) => values[f.name] && f.type !== 'heading' && f.type !== 'note').map((f) => <div key={f.name}><dt>{f.label}</dt><dd>{show(f, values[f.name])}</dd></div>)}</dl>
        </section>)}
      </div>
      {razorpay.enabled && coupon && <p className="co-msg" role="status">Coupon <b translate="no">{coupon.code}</b> applied: you pay <b translate="no">{total}</b>.</p>}
      {bump && <BumpOffer values={values}/>}
      <label className="co-agree"><input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); if (e.target.checked) setStatus({state: 'idle', message: ''}); }}/> <span>I agree to the <Link href={termsHref.terms} target="_blank">terms</Link>, <Link href={termsHref.refund} target="_blank">refund policy</Link> and <Link href={termsHref.disclaimer} target="_blank">disclaimer</Link>, and understand that numerology offers guidance, not guaranteed outcomes.</span></label>
      {status.message && <p className={status.state === 'error' ? 'co-msg is-error' : 'co-msg'} role="status">{status.message}</p>}
      {paypal?.enabled && <div className="co-paypal" ref={paypalBox}/>}
      {razorpay.enabled && <button type="button" className={paypal?.enabled ? 'hv-button co-pay' : 'hv-button hv-button--gold co-pay'} onClick={pay} disabled={status.state === 'busy'}><Lock size={18}/> {status.state === 'busy' ? 'Please wait…' : usd ? `Pay ${total} by card` : `Pay ${total} securely`}</button>}
      {!razorpay.enabled && !paypal?.enabled && <div className="co-offline">
          <p><b>{usd ? 'Online payment in US dollars is being set up.' : razorpay.reason}</b> Send this booking to Adarshh on WhatsApp and the team will confirm your slot and share a payment link.</p>
          <a className="hv-button hv-button--whatsapp co-pay" href={agreed ? whatsappUrl(whatsapp, summaryText()) : undefined} onClick={(e) => { if (!agreed) { e.preventDefault(); setStatus({state: 'error', message: 'Please accept the terms to continue.'}); } else track(funnel, 'whatsapp', item); }} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={20}/> Confirm booking on WhatsApp</a>
        </div>}
      {razorpay.mode === 'test' && razorpay.enabled && <p className="co-test">Test mode: use Razorpay test card 4111 1111 1111 1111{usd ? '' : ' or UPI ID success@razorpay'}. No real money is charged.</p>}
      {paypal?.mode === 'test' && paypal.enabled && <p className="co-test">PayPal sandbox: sign in with a sandbox buyer account from developer.paypal.com. No real money is charged.</p>}
      <ul className="co-trust">
        <li><ShieldCheck size={16}/> {usd ? 'Payments processed by PayPal and Razorpay' : 'Payments processed by Razorpay'}</li>
        <li><CreditCard size={16}/> {usd ? 'PayPal, debit and credit cards, in US dollars' : 'UPI, cards, net banking and wallets'}</li>
        <li><Lock size={16}/> We never see or store your card details</li>
      </ul>
      {review && <ReviewCards reviews={[review]} className="is-single"/>}
      <div className="co-actions"><button type="button" className="hv-link" onClick={() => setStep(1)}><ArrowLeft size={16}/> Back</button></div>
    </div>}
  </div></LocalizedContent>;
}
