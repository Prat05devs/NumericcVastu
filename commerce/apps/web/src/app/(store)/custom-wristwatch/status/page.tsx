'use client';
import {Suspense, useCallback, useEffect, useRef, useState} from 'react';
import {useRouter, useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {call, newKey, post} from '@/lib/client';
import {date, inr, label} from '@/lib/format';
import {saveOrderToken} from '@/lib/orders';
import {AddressFields, EMPTY_ADDRESS, addressBody, addressErrors, contactErrors} from '@/components/store/AddressFields';
import {waLink, WhatsAppIcon} from '@/components/store/ui';

type Quote = {version: number; status: string; totalPaise: string; expiresAt: string; terms: string; orderId: string | null; orderToken: string | null; items: {description: string; qty: number; unitPaise: string; taxPaise: string}[]};
type Req = {referenceCode: string; status: string; notes: string; details: {name: string; phone: string}; quotes: Quote[]};
/** What each state means for the customer. Anything else shows its own name. */
const MEANS: Record<string, string> = {
  REQUESTED: 'We have your request and will read it soon.',
  REVIEWING: 'We are reading your numbers. Your quotation comes by email.',
  QUOTED: 'Your quotation is ready.',
  PAYMENT_PENDING: 'You accepted the quotation. Only the payment is left.',
  IN_PROGRESS: 'Your watch is being made.',
  COMPLETED: 'Your watch is complete. Thank you.',
};

function RequestStatus() {
  const sp = useSearchParams();
  const [ref, setRef] = useState(sp.get('ref') ?? '');
  const [token, setToken] = useState(sp.get('t') ?? '');
  const [req, setReq] = useState<Req | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async (reference: string, access: string) => {
    setError('');
    const r = await call<Req>('GET', `/custom-requests/${encodeURIComponent(reference.trim())}`, undefined, access ? {'X-Request-Token': access.trim()} : {});
    if (r.ok) setReq(r.data); else setError('We could not open this request. Use the link in our email, or message us on WhatsApp.');
  }, []);
  useEffect(() => {
    const r = sp.get('ref');
    if (!r) return;
    const t = sp.get('t') ?? localStorage.getItem(`sc_req_${r}`) ?? '';
    setToken(t);
    void load(r, t);
  }, [sp, load]);
  const open = req?.quotes[0];
  return (
    <div className="w narrow">
      <h1 className="disp">Your watch request</h1>
      {error && <p className="note bad" role="alert">{error}</p>}
      {!req && (
        <form className="card step" onSubmit={(e) => { e.preventDefault(); void load(ref, token); }}>
          <div className="field"><label htmlFor="ref">Reference</label><input id="ref" className="in" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="NVW-…" required /></div>
          <button className="btn">Open</button>
        </form>
      )}
      {req && <section className="card step"><h2>{req.referenceCode}</h2><p>{MEANS[req.status] ?? label(req.status)}</p>{req.notes && <p className="note info">{req.notes}</p>}</section>}
      {req && open && (
        <section className="card sum still">
          <h2>Your quotation</h2>
          {open.items.map((i, n) => <div key={n} className="r"><span>{i.description}{i.qty > 1 && ` × ${i.qty}`}</span><b>{inr((BigInt(i.unitPaise) * BigInt(i.qty)).toString())}</b></div>)}
          {open.items.some((i) => i.taxPaise !== '0') && <div className="r"><span>GST</span><b>{inr(open.items.reduce((sum, i) => sum + BigInt(i.taxPaise), 0n).toString())}</b></div>}
          <div className="r total"><span>Total</span><span>{inr(open.totalPaise)}</span></div>
          <p className="small" style={{whiteSpace: 'pre-wrap'}}>{open.terms}</p>
          {open.status === 'SENT' && <p className="hint">This price is held until {date(open.expiresAt)}.</p>}
          {open.status === 'EXPIRED' && <p className="note warn">This quotation has expired. Message us and we will send a fresh one.</p>}
          {open.orderId && <Link className="btn" href={`/orders/${open.orderId}?t=${open.orderToken}`}>{req.status === 'PAYMENT_PENDING' ? 'Pay now' : 'See my order'}</Link>}
        </section>
      )}
      {req?.status === 'QUOTED' && open?.status === 'SENT' && <Accept req={req} quote={open} token={token} />}
      <a className="lnk help" href={waLink(req ? `Namaste, I have a question about my watch request ${req.referenceCode}.` : 'Namaste, I have a question about my watch request.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask us on WhatsApp</a>
    </div>
  );
}

/** Saying yes to a quotation: where the watch goes, then straight to payment. */
function Accept({req, quote, token}: {req: Req; quote: Quote; token: string}) {
  const router = useRouter();
  const [name, setName] = useState(req.details.name);
  const [phone, setPhone] = useState(req.details.phone);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [tried, setTried] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(newKey());
  const contact = contactErrors(name, phone);
  const missing: Record<string, string> = {...(contact.name && {fullName: contact.name}), ...(contact.phone && {phone: contact.phone}), ...addressErrors(address)};
  const errors = tried ? missing : {};
  async function accept(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    const first = Object.keys(missing)[0];
    if (first) return document.getElementById(first)?.focus();
    setBusy(true); setMessage('');
    const r = await post<{orderId: string; orderAccessToken: string}>(`/custom-requests/${req.referenceCode}/accept-quote`, {version: quote.version, acceptTerms: true, shippingAddress: addressBody(name, phone, address)}, {'X-Request-Token': token, 'Idempotency-Key': key.current});
    setBusy(false);
    if (!r.ok) return setMessage(r.error.message);
    saveOrderToken(r.data.orderId, r.data.orderAccessToken);
    router.push(`/orders/${r.data.orderId}?pay=1`);
  }
  return (
    <form className="card step" onSubmit={accept} noValidate>
      <h2>Where should we send it?</h2>
      <div className="g2">
        <div className="field"><label htmlFor="fullName">Full name</label><input id="fullName" className="in" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={Boolean(errors.fullName)} />{errors.fullName && <span className="hint err">{errors.fullName}</span>}</div>
        <div className="field"><label htmlFor="phone">WhatsApp number</label><input id="phone" className="in" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={Boolean(errors.phone)} />{errors.phone && <span className="hint err">{errors.phone}</span>}</div>
      </div>
      <AddressFields value={address} onChange={(next) => setAddress((a) => ({...a, ...next}))} errors={errors} />
      {message && <p className="note bad" role="alert">{message}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'One moment…' : `Accept and pay ${inr(quote.totalPaise)}`}</button>
      <p className="hint" style={{textAlign: 'center'}}>By paying you accept the quotation’s terms and our <Link className="ul" href="/policies/terms" target="_blank">terms</Link>.</p>
    </form>
  );
}

export default function RequestStatusPage() {
  return <Suspense fallback={<div className="w narrow"><p className="muted">Loading…</p></div>}><RequestStatus /></Suspense>;
}
