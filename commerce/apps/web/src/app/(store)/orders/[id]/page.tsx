'use client';
import {Suspense, use, useCallback, useEffect, useState} from 'react';
import type {IndianAddress} from '@sc/contracts';
import {useRouter, useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {call, post} from '@/lib/client';
import {setQty} from '@/lib/cart';
import {inr, dateTime, date, label} from '@/lib/format';
import {orderToken, tokenHeader} from '@/lib/orders';
import {Pay} from '@/components/checkout/Pay';
import {Tracking, type TrackingView} from '@/components/store/Tracking';
import {EmptyPhoto, Icon, SHOP, cleanTitle, waLink, WhatsAppIcon} from '@/components/store/ui';
import {track} from '@/lib/analytics';

type Order = {id: string; publicCode: string; status: string; paymentStatus: string; totalPaise: string; subtotalPaise: string; discountPaise: string; shippingPaise: string; taxPaise: string; refundedPaise: string; paymentDueAt: string; createdAt: string; paidAt: string | null; email: string; shippingAddress?: IndianAddress; payments: {status: string; provider: string; providerPaymentId: string | null}[]; lines: {id: string; variantId: string; title: string; image: string | null; qty: number; totalPaise: string}[]; reports: {report: string; title: string; pricePaise: string; link: string | null}[]; verifyingPayment: boolean; madeToOrder: boolean};
const PAID = ['PAID', 'PAID_REVIEW', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

function OrderPageInner({params}: {params: Promise<{id: string}>}) {
  const {id} = use(params);
  const sp = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [tracking, setTracking] = useState<TrackingView | null>(null);
  // Checks left after the provider reported a payment: the bank's confirmation can land a few seconds later.
  const [checks, setChecks] = useState(0);
  const [reported, setReported] = useState(false);
  const router = useRouter();

  const load = useCallback(async (t: string | null, ask = false) => {
    if (ask) await post(`/orders/${id}/payment-sync`, {}, tokenHeader(t));
    const r = await call<Order>('GET', `/orders/${id}`, undefined, tokenHeader(t));
    setOrder(r.ok ? r.data : null);
    if (r.ok && !['AWAITING_PAYMENT', 'PAYMENT_FAILED', 'CANCELLED'].includes(r.data.status)) {
      const tr = await call<TrackingView>('GET', `/orders/${id}/tracking`, undefined, tokenHeader(t));
      if (tr.ok) setTracking(tr.data);
    }
    return r.ok ? r.data : null;
  }, [id]);
  // Coming back to an order whose payment was started earlier: ask the provider once before offering to pay again.
  useEffect(() => { const t = orderToken(id, sp.get('t')); setToken(t); void load(t).then((o) => { if (o?.verifyingPayment) void load(t, true); }); }, [id, sp, load]);
  useEffect(() => {
    if (!checks) return;
    const t = setTimeout(async () => { const o = await load(token, true); setChecks((n) => (o && ['AWAITING_PAYMENT', 'PAYMENT_FAILED'].includes(o.status) ? n - 1 : 0)); }, 7000);
    return () => clearTimeout(t);
  }, [checks, token, load]);

  // Visitor counts: the shop funnel's last step.
  useEffect(() => { if (order && PAID.includes(order.status)) track('paid'); }, [order?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (order === undefined) return <div className="w" style={{padding: '40px 0'}}><p className="muted">Loading your order…</p></div>;
  if (order === null) return <div className="w" style={{paddingTop: 24}}><div className="card empty"><EmptyPhoto /><h1 className="disp">We couldn’t open this order</h1><p className="muted">Open the link in your confirmation email, or sign in with the email you used.</p><Link className="btn" href="/account">Sign in</Link></div></div>;
  const unpaid = ['AWAITING_PAYMENT', 'PAYMENT_FAILED'].includes(order.status);
  const paid = PAID.includes(order.status);
  const lapsed = !order.paidAt && (order.status === 'CANCELLED' || (unpaid && new Date(order.paymentDueAt) <= new Date()));
  const confirming = unpaid && reported;
  /** The pieces of an order that lapsed go back into the cart, so nothing has to be found again. */
  async function orderAgain() { for (const l of order!.lines) await setQty(l.variantId, l.qty); router.push('/cart'); }
  const payment = order.payments.find((p) => p.status === 'CAPTURED');
  const to = order.shippingAddress;
  const summary = (
    <aside className="card sum receipt">
      <h2>{paid ? 'Receipt' : 'Your order'}</h2>
      <p className="small">Order {order.publicCode}<br />{paid ? `Paid on ${date(order.paidAt ?? order.createdAt)}` : `Placed on ${date(order.createdAt)}`}{payment?.providerPaymentId && <><br />Payment ID: {payment.providerPaymentId}</>}</p>
      {order.lines.map((l) => <div key={l.id} className="mini-line"><div className="pic"><span className="q">{l.qty}</span>{l.image && <img src={l.image} alt="" />}</div><b style={{fontSize: 13.5}}>{cleanTitle(l.title)}</b><b>{inr(l.totalPaise)}</b></div>)}
      <div className="r"><span>Subtotal</span><b>{inr(order.subtotalPaise)}</b></div>
      {order.discountPaise !== '0' && <div className="r save"><span>Discount</span><span>−{inr(order.discountPaise)}</span></div>}
      <div className="r"><span>Delivery</span><span>{order.shippingPaise === '0' ? 'Included' : inr(order.shippingPaise)}</span></div>
      {order.reports.map((r) => <div key={r.report} className="r"><span>{r.title}</span><span>{inr(r.pricePaise)}</span></div>)}
      <div className="r total"><span>{paid ? 'Total paid' : 'Total'}</span><span>{inr(order.totalPaise)}</span></div>
      {order.refundedPaise !== '0' && <div className="r"><span>Refunded</span><span>{inr(order.refundedPaise)}</span></div>}
      {to && <p className="small"><b>Delivering to</b><br />{[to.fullName, to.line1, to.line2, to.locality && `Landmark: ${to.locality}`, `${to.city}, ${to.state} ${to.postalCode}`].filter(Boolean).join(', ')}</p>}
      {paid ? <button className="btn light noprint" onClick={() => window.print()}>Print or save receipt</button> : <p className="small">Status: {label(order.status)}</p>}
    </aside>
  );
  return (
    <div className="w" style={{padding: '30px 0 0'}}>
      <div className="center">
        {paid && <div className="okmark"><Icon name="check" /></div>}
        <span className="eyebrow">Order {order.publicCode}</span>
        <h1 className="disp">{order.status === 'PAID_REVIEW' ? 'Payment received. We’re checking stock.' : paid ? 'Thank you. Your order is confirmed.' : confirming ? 'Confirming your payment…' : lapsed ? 'This order was not paid in time' : unpaid ? 'One last step: payment' : label(order.status)}</h1>
        {paid && <p className="muted">{order.status === 'PAID_REVIEW' ? 'Our team will contact you shortly. If we can’t fulfil it, you get a full refund.' : `We have emailed your receipt to ${order.email}.${payment?.provider === 'razorpay' ? ' Razorpay sends a payment confirmation too.' : ''}`}</p>}
      </div>
      <div className="cartlay" style={{marginTop: 28}}>
        <div className="card next">
          {confirming ? <>
            <p className="note info" role="status">{checks ? 'We are checking with the bank. This usually takes a few seconds.' : 'The bank has not confirmed it yet. We will email you as soon as it does, so please don’t pay again.'}</p>
            {!checks && <button className="btn light" onClick={() => setChecks(3)}>Check again</button>}
          </> : lapsed && order.madeToOrder ? <p>This quotation was not paid in time. Message us below and we will send you a fresh one.</p> : lapsed ? <>
            <p>These pieces are no longer kept for you, but you can order them again in one tap.</p>
            <button className="btn" onClick={orderAgain}>Put these back in my cart</button>
          </> : unpaid && <>
            {order.status === 'PAYMENT_FAILED' && <p className="note warn">That payment did not go through. If your bank shows a charge, it returns the money by itself. Please try again, perhaps with UPI or another card.</p>}
            <h2>Pay {inr(order.totalPaise)}</h2>
            <Pay orderId={order.id} token={token} totalPaise={order.totalPaise} autoStart={sp.get('pay') === '1' && order.status === 'AWAITING_PAYMENT'} onDone={(ok) => { setReported(ok); setChecks(ok ? 6 : 0); void load(token); }} />
            <p className="hint">{order.madeToOrder ? 'This price is held' : 'Your pieces are kept for you'} until {dateTime(order.paymentDueAt)}.</p>
          </>}
          {paid && <>
            <h2>What happens next</h2>
            {tracking && <Tracking t={tracking} orderId={order.id} token={token} />}
          </>}
          {paid && order.reports.map((r) => (
            <div key={r.report} className="note info between noprint"><span><b>{r.title}</b><br />{r.link ? 'Ready to read, in English or Hindi.' : 'Opens here once we have checked your order.'}</span>{r.link && <a className="btn sm" href={r.link} target="_blank" rel="noopener noreferrer">Open my report</a>}</div>
          ))}
          {paid && !order.reports.length && <p>While you wait, see what your birth date says with our <a className="lnk" href={`${SHOP.main}/numerology-calculator`}>free numerology calculator</a>.</p>}
          <a className="lnk help" href={waLink(`Namaste, I have a question about order ${order.publicCode}.`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> A question about this order? Message us on WhatsApp</a>
        </div>
        {summary}
      </div>
      {paid && <div className="card" style={{padding: 20, marginTop: 18}}><div className="between"><span><b>Faster next time</b><span className="hint">Sign in with a code sent to your email, and your address is filled in for you. No password.</span></span><Link className="btn light" href="/account">Sign in</Link></div></div>}
    </div>
  );
}

export default function OrderPage(props: {params: Promise<{id: string}>}) {
  return <Suspense fallback={<div className="w" style={{padding: '40px 0'}}><p className="muted">Loading…</p></div>}><OrderPageInner {...props} /></Suspense>;
}
