'use client';
import {DELIVERY_TIME, isOnlySize, type ReportKey} from '@sc/contracts';
import {useEffect, useRef, useState} from 'react';
import {preconnect} from 'react-dom';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {call, get, newKey, post} from '@/lib/client';
import {cartId, remember, type CartView} from '@/lib/cart';
import {inr} from '@/lib/format';
import {saveOrderToken} from '@/lib/orders';
import {preview, saveCoupon, savedCoupon, type Preview} from '@/lib/preview';
import {CouponBox} from '@/components/store/CouponBox';
import type {Offer} from '@/components/store/Ticker';
import {AddressFields, EMPTY_ADDRESS, addressBody, addressErrors, contactErrors, tenDigits} from '@/components/store/AddressFields';
import {EMPTY_REPORT_FOR, ReportOffer, reportBody, reportErrors} from '@/components/checkout/ReportOffer';
import {EmptyPhoto, Icon, WhatsAppIcon, cleanTitle, waLink} from '@/components/store/ui';
import {track} from '@/lib/analytics';

const EMPTY = {email: '', whatsapp: '', fullName: '', ...EMPTY_ADDRESS, marketing: false, reports: [] as ReportKey[], ...EMPTY_REPORT_FOR};
type Saved = {fullName: string; phone: string; line1: string; line2: string | null; locality: string | null; city: string; region: string; postalCode: string};
/** What was typed stays in this tab, so a refresh or a look back at the cart loses nothing. Cleared once the order is placed. */
const DRAFT = 'sc_checkout';
const readDraft = (): Partial<typeof EMPTY> => { try { return JSON.parse(sessionStorage.getItem(DRAFT) ?? '{}') as Partial<typeof EMPTY>; } catch { return {}; } };

/**
 * One page, no account needed: who it is for, where it goes, pay. Delivery is included in prices, so the one delivery
 * method is chosen automatically. The total shown is the server's, checked again on every change and when the order is
 * placed (PRICE_CHANGED → refreshed, never charged wrongly). Razorpay opens on the order page right after.
 */
export default function CheckoutPage() {
  const router = useRouter();
  const [id, setId] = useState<string | null | undefined>(undefined);
  const [cart, setCart] = useState<CartView | null>(null);
  const [pv, setPv] = useState<Preview | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [coupon, setCoupon] = useState('');
  const [signedIn, setSignedIn] = useState<{addresses: Saved[]} | null>(null);
  const [tried, setTried] = useState(false);
  const [refused, setRefused] = useState<Record<string, string>>({}); // what the server would not accept, until something is changed
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [pricing, setPricing] = useState(false);
  const [pricedFor, setPricedFor] = useState('');
  const [showSummary, setShowSummary] = useState(false);
  const key = useRef(newKey());
  const shipping = pv?.shippingOptions[0]?.id ?? '';
  const [round, setRound] = useState(0); // raised to price again when nothing else changed
  // Only what is still offered counts: a draft can hold a report that has since been withdrawn.
  const reports = form.reports.filter((k) => !pv || pv.reports.some((r) => r.report === k));
  const wanted = reports.join(',');
  const inputsKey = `${coupon}|${shipping}|${wanted}|${round}`;

  // Visitor counts: the shop funnel's checkout step.
  useEffect(() => { track('checkout'); preconnect('https://checkout.razorpay.com'); }, []);
  useEffect(() => { if (form !== EMPTY) sessionStorage.setItem(DRAFT, JSON.stringify(form)); }, [form]);
  useEffect(() => {
    const c = cartId();
    setId(c);
    setCoupon(savedCoupon());
    const draft = readDraft();
    setForm((f) => ({...f, ...draft}));
    // Signed in: start from the last address used, unless something is already typed.
    void get<{email: string; name: string | null; phone: string | null}>('/me').then(async (me) => {
      if (!me.ok) return;
      const list = await get<Saved[]>('/me/addresses');
      const last = list.ok ? list.data[0] : undefined;
      setSignedIn({addresses: list.ok ? list.data : []});
      if (!draft.postalCode) setForm((f) => ({...f, email: f.email || me.data.email, fullName: f.fullName || last?.fullName || me.data.name || '', whatsapp: f.whatsapp || last?.phone || me.data.phone || '', ...(last && {line1: last.line1, line2: last.line2 ?? '', locality: last.locality ?? '', city: last.city, state: last.region, postalCode: last.postalCode})}));
    });
    if (c) void call<CartView>('GET', `/carts/${c}`).then((r) => { if (r.ok) setCart(r.data); else setId(null); });
    void get<Offer[]>('/offers').then((r) => r.ok && setOffers(r.data));
  }, []);
  useEffect(() => {
    if (!id) return;
    const t = setTimeout(async () => {
      setPricing(true);
      const r = await preview(id, {couponCode: coupon || undefined, shippingMethodId: shipping || undefined, reports: wanted ? (wanted.split(',') as ReportKey[]) : undefined});
      setPricing(false);
      if (!r.ok) return setMessage(r.error.message);
      setPv(r.data);
      const ship = r.data.shippingOptions[0]?.id ?? '';
      if (ship === shipping) setPricedFor(inputsKey);
    }, 250);
    return () => clearTimeout(t);
  }, [id, coupon, inputsKey, shipping, wanted]);

  const edit = (next: Partial<typeof EMPTY>) => { setForm((f) => ({...f, ...next})); setRefused({}); setMessage(''); };
  function validate(): Record<string, string> {
    const contact = contactErrors(form.fullName, form.whatsapp);
    return {
      ...(contact.name && {fullName: contact.name}),
      ...(contact.phone && {whatsapp: contact.phone}),
      ...(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) && {email: 'Enter your email, for the receipt and tracking ID.'}),
      ...addressErrors(form),
      ...(reports.length > 0 && reportErrors(form)),
    };
  }
  /** The report's details start from the buyer's own. */
  const chooseReports = (next: ReportKey[]) => edit({reports: next, reportName: form.reportName || form.fullName, reportPhone: form.reportPhone || tenDigits(form.whatsapp)});
  // After the first try, each message goes away as soon as its field is right.
  const errors = {...(tried && validate()), ...refused};
  async function place(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !pv) return;
    setTried(true);
    const v = validate();
    if (Object.keys(v).length) { setMessage('Please check the highlighted fields.'); document.getElementById(Object.keys(v)[0]!)?.focus(); return; }
    setBusy(true); setMessage('');
    const address = addressBody(form.fullName, form.whatsapp, form);
    const r = await post<{orderId: string; orderAccessToken: string}>('/checkout/orders', {cartId: id, email: form.email.trim(), shippingAddress: address, shippingMethodId: shipping, ...(coupon && {couponCode: coupon}), acceptTerms: true, marketingConsent: form.marketing, reports: reportBody(reports, form), expectedTotalPaise: pv.breakdown.totalPaise}, {'Idempotency-Key': key.current});
    setBusy(false);
    if (!r.ok) {
      if (r.error.code === 'VALIDATION_FAILED' && Array.isArray(r.error.details)) setRefused(Object.fromEntries((r.error.details as {path: string; message: string}[]).map((d) => [d.path.replace('shippingAddress.', '').replace('phone', 'whatsapp'), d.message])));
      if (r.error.code === 'PRICE_CHANGED') { key.current = newKey(); setRound((n) => n + 1); }
      return setMessage(r.error.message);
    }
    saveOrderToken(r.data.orderId, r.data.orderAccessToken);
    if (signedIn && !signedIn.addresses.some((a) => a.line1 === address.line1 && a.postalCode === address.postalCode)) void post('/me/addresses', address);
    sessionStorage.removeItem(DRAFT);
    saveCoupon('');
    remember(null);
    router.push(`/orders/${r.data.orderId}?pay=1`);
  }

  if (id === undefined) return <div className="w" style={{padding: '40px 0'}}><p className="muted">Loading checkout…</p></div>;
  if (!id) return <div className="w" style={{paddingTop: 24}}><div className="card empty"><EmptyPhoto /><h1 className="disp">Your cart is empty</h1><p className="muted">Add a piece to check out.</p><Link className="btn" href="/shop">Shop the collection</Link></div></div>;
  const b = pv?.breakdown;
  const ready = Boolean(pv?.shippingConfigured) && pricedFor === inputsKey && !pricing;
  const total = b ? inr(b.totalPaise) : '…';
  const err = (k: string) => errors[k] ? <span id={`${k}-err`} className="hint err">{errors[k]}</span> : null;
  const inProps = (k: 'email' | 'whatsapp' | 'fullName') => ({id: k, className: 'in', value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => edit({[k]: e.target.value}), 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `${k}-err` : undefined});
  const summary = (
    <div className="card sum" aria-live="polite">
      <h2>Order summary</h2>
      {cart?.items.map((i) => (
        <div key={i.variantId} className="mini-line"><div className="pic"><span className="q">{i.qty}</span>{i.image && <img src={i.image} alt="" />}</div><div><b style={{fontSize: 13.5}}>{cleanTitle(i.productTitle)}</b>{!isOnlySize(i.title) && <span className="hint">{i.title}</span>}</div><b>{inr((BigInt(i.unitPricePaise) * BigInt(i.qty)).toString())}</b></div>
      ))}
      <CouponBox code={coupon} valid={coupon ? (pv?.coupon?.valid ?? null) : null} message={pv?.coupon?.message} saved={b && b.discountPaise !== '0' && b.coupon ? inr(b.discountPaise) : undefined} onApply={(c) => { saveCoupon(c); setCoupon(c); }} onRemove={() => { saveCoupon(''); setCoupon(''); }} busy={pricing} offers={offers} />
      {b ? <>
        <div className="r"><span>Subtotal</span><b>{inr(b.subtotalPaise)}</b></div>
        {b.discountPaise !== '0' && <div className="r save"><span>{b.coupon ? `Coupon ${coupon}` : b.campaign?.label ?? 'Discount'}</span><span>−{inr(b.discountPaise)}</span></div>}
        <div className="r"><span>Delivery</span><span>{b.shippingPaise === '0' ? 'Included' : inr(b.shippingPaise)}</span></div>
        {b.taxMode === 'EXCLUSIVE' && <div className="r"><span>GST</span><span>{inr(b.taxPaise)}</span></div>}
        {b.addOns.map((a) => <div key={a.id} className="r"><span>{a.label}</span><span>{inr(a.amountPaise)}</span></div>)}
        <div className="r total"><span>Total</span><span>{inr(b.totalPaise)}</span></div>
        <p className="small">{b.taxMode === 'EXCLUSIVE' ? 'GST shown separately. ' : 'All taxes included. '}Arrives in {DELIVERY_TIME}.</p>
      </> : <p className="muted">Calculating…</p>}
    </div>
  );
  return (
    <form className="w" style={{paddingTop: 22}} onSubmit={place} noValidate>
      <div className="between" style={{marginBottom: 14}}><Link className="lnk" href="/cart">← Back to cart</Link><span className="secure"><Icon name="lock" /> Secure checkout</span></div>
      <div className="co">
        <section style={{display: 'grid', gap: 12}}>
          <button type="button" className="card msum between" style={{padding: '12px 14px', width: '100%', display: undefined}} onClick={() => setShowSummary((s) => !s)} aria-expanded={showSummary}><span><b>{showSummary ? 'Hide' : 'Show'} order summary</b> {showSummary ? '▴' : '▾'}</span><b>{total}</b></button>
          {showSummary && <div className="msum-body">{summary}</div>}
          <div className="card step"><h2><i>1</i>Your details</h2>
            <div className="field"><label htmlFor="fullName">Full name</label><input {...inProps('fullName')} autoComplete="name" />{err('fullName')}</div>
            <div className="g2">
              <div className="field"><label htmlFor="whatsapp">WhatsApp number</label><input {...inProps('whatsapp')} type="tel" autoComplete="tel" inputMode="tel" />{err('whatsapp') ?? <span className="hint">The courier calls this number too.</span>}</div>
              <div className="field"><label htmlFor="email">Email</label><input {...inProps('email')} type="email" autoComplete="email" inputMode="email" />{err('email') ?? <span className="hint">For your receipt and tracking ID.</span>}</div>
            </div>
          </div>
          <div className="card step"><h2><i>2</i>Delivery address</h2>
            <AddressFields value={form} onChange={edit} errors={errors} />
          </div>
          {pv && <ReportOffer offered={pv.reports} chosen={reports} value={form} errors={errors} onChoose={chooseReports} onChange={edit} />}
          <div className="card step"><h2><i>3</i>Payment</h2>
            <div className="radio"><span className="dot" aria-hidden="true" /><span><b>UPI, card, net banking or wallet</b><span>Razorpay opens next. We never see your card details.</span></span></div>
            {pv && !pv.shippingConfigured && <p className="note warn">Delivery is being set up, so orders can’t be placed just yet. Please try again shortly or <a className="lnk" href={waLink('Namaste, I would like to place an order.')} target="_blank" rel="noopener noreferrer">message us</a>.</p>}
            <label className="tick"><input type="checkbox" checked={form.marketing} onChange={(e) => edit({marketing: e.target.checked})} /><span>Email me about new pieces and offers (optional)</span></label>
            {message && <p className="note bad" role="alert">{message}</p>}
            <button className="btn block" disabled={busy || !ready}>{busy ? 'Placing your order…' : !ready ? 'Updating total…' : `Pay ${total}`}</button>
            <p className="hint" style={{textAlign: 'center'}}>By paying you agree to our <Link className="ul" href="/policies/terms" target="_blank">terms</Link>, <Link className="ul" href="/policies/shipping-policy" target="_blank">delivery</Link> and <Link className="ul" href="/policies/returns-policy" target="_blank">returns</Link> policies.</p>
          </div>
          <a className="lnk help" href={waLink('Namaste, I need help placing my order.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Need help? Message us on WhatsApp</a>
        </section>
        <aside className="side">{summary}</aside>
      </div>
    </form>
  );
}
