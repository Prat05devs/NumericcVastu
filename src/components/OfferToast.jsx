'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useMemo, useRef, useState} from 'react';
import LocalizedContent from '../i18n/LocalizedContent';
import {promoFor, reportOffer} from '../data/offers';
import {useSales} from './SaleProvider';
import Price from './Price';

const SEEN = 'nv-offer-toast'; // per browser session: 'closed' once dismissed
const HIDE_ON = ['/checkout', '/my-report', '/book-consultation'];
/** Decorations (back office → Sales & festive themes) that also turn the corner card into a centred festive pop-up. */
const FESTIVE = ['snow'];
const left = (end, now) => {
  const ms = Math.max(0, new Date(end).getTime() - now);
  const d = Math.floor(ms / 86_400_000), h = Math.floor((ms % 86_400_000) / 3_600_000), m = Math.floor((ms % 3_600_000) / 60_000);
  return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`;
};

/**
 * Corner offer card, the way large stores announce a running sale: slides in after a short pause or a third of the
 * page, alternates between offers, closes to a small "Offers" tab and does not pop up again in the same session.
 * Shows only real offers: a running website sale (back office) and the report's own promotion.
 */
export default function OfferToast() {
  const path = usePathname();
  const sales = useSales();
  const [now, setNow] = useState(0);
  const [state, setState] = useState('hidden'); // hidden | open | tab
  const [i, setI] = useState(0);
  const sale = sales.find((s) => new Date(s.endsAt).getTime() > (now || Date.now()));
  const reportPromo = now ? promoFor(reportOffer, new Date(now)) : null;
  const offers = useMemo(() => [
    sale && {key: 'sale', tag: sale.name, title: sale.rule?.type === 'PERCENT' ? `${sale.rule.maxDiscountPaise ? 'Up to ' : ''}${sale.rule.percentBp / 100}% off consultations and courses` : 'Festival prices on consultations and courses', ends: sale.endsAt, href: '/consultations', cta: 'See the offers'},
    reportPromo && {key: 'report', tag: reportPromo.label, title: 'Your complete numerology report', price: true, href: '/numerology-report#order', cta: 'Get my report'},
  ].filter(Boolean), [sale, reportPromo]);
  const hidden = HIDE_ON.some((p) => path?.startsWith(p));

  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (hidden || !offers.length) return;
    let closed = false;
    try { closed = sessionStorage.getItem(SEEN) === 'closed'; } catch {}
    if (closed) { setState('tab'); return; }
    // Someone filling in a form (calculator, report, booking) is never interrupted: from their first field on,
    // this page shows only the small Offers tab.
    const FIELD = 'input, select, textarea';
    let busy = document.activeElement?.matches?.(FIELD) ?? false;
    const open = () => { if (!busy) setState((s) => (s === 'hidden' ? 'open' : s)); };
    const onFocus = (e) => { if (e.target?.matches?.(FIELD)) { busy = true; setState((s) => (s === 'hidden' ? 'tab' : s)); } };
    const timer = setTimeout(open, 6000);
    const onScroll = () => { if (window.scrollY > document.documentElement.scrollHeight * 0.33 - window.innerHeight) open(); };
    window.addEventListener('scroll', onScroll, {passive: true});
    document.addEventListener('focusin', onFocus);
    return () => { clearTimeout(timer); window.removeEventListener('scroll', onScroll); document.removeEventListener('focusin', onFocus); };
  }, [hidden, offers.length]);
  useEffect(() => {
    if (state !== 'open' || offers.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % offers.length), 7000);
    return () => clearInterval(t);
  }, [state, offers.length]);

  if (hidden || !offers.length || state === 'hidden') return null;
  const close = () => { setState('tab'); try { sessionStorage.setItem(SEEN, 'closed'); } catch {} };
  if (state === 'open' && FESTIVE.includes(sale?.decoration)) return <FestivePopup sale={sale} now={now} onClose={close}/>;
  if (state === 'tab') return <LocalizedContent><button type="button" className="ot-tab" onClick={() => setState('open')} aria-label="Show current offers"><span aria-hidden="true">🎁</span> Offers</button></LocalizedContent>;
  const o = offers[i % offers.length];
  return <LocalizedContent><aside className="ot" role="complementary" aria-label="Current offer" aria-live="polite">
    <button type="button" className="ot-x" onClick={close} aria-label="Close offer">×</button>
    <span className="ot-tag">{o.tag}</span>
    <b className="ot-title">{o.title}</b>
    {o.price && <span className="ot-price"><Price offer={reportOffer}/></span>}
    {o.ends && <span className="ot-ends">Ends in <strong>{left(o.ends, now)}</strong></span>}
    <Link className="ot-cta" href={o.href} onClick={close}>{o.cta} →</Link>
    {offers.length > 1 && <span className="ot-dots" aria-hidden="true">{offers.map((x, k) => <i key={x.key} className={k === i % offers.length ? 'on' : ''}/>)}</span>}
  </aside></LocalizedContent>;
}

/** What the sale covers on the website: blank means consultations and courses (as the API decides). */
function covers(sale) {
  const fam = sale.rule?.families || [];
  const consult = !fam.length || fam.includes('CONSULTATION'), course = !fam.length || fam.includes('COURSE');
  return consult && course ? 'on all consultations and courses' : consult ? 'on all consultations' : 'on all courses';
}

/**
 * The festive version of the offer card: a centred modal dialog (native <dialog>, so focus stays inside, Escape and
 * a click outside close it). Shown once per browser session; closing leaves the small "Offers" tab.
 */
function FestivePopup({sale, now, onClose}) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const r = sale.rule || {};
  const deal = r.type === 'PERCENT' ? <>{r.percentBp / 100}<small>%</small></> : <>₹{Number(r.amountPaise || 0) / 100}</>;
  return <LocalizedContent><dialog ref={ref} className={`fx fx--${sale.decoration}`} aria-labelledby="fx-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="fx-card">
      <span className="fx-lights" aria-hidden="true">{Array.from({length: 11}, (_, k) => <i key={k}/>)}</span>
      <button type="button" className="fx-x" onClick={onClose} aria-label="Close offer">×</button>
      <span className="fx-badge" aria-hidden="true">❄</span>
      <span className="fx-tag">Limited-time festive offer</span>
      <h2 id="fx-title" className="fx-title" translate="no">{sale.name}</h2>
      <div className="fx-deal">
        <b className="fx-amount">{r.type === 'PERCENT' && r.maxDiscountPaise && <span className="fx-upto">Up to</span>}{deal} <span>OFF</span></b>
        <span className="fx-on"><span>{covers(sale)}</span><small>Applied automatically at checkout</small></span>
      </div>
      <nav className="fx-chips" aria-label="Sale offers">
        <Link href="/consultations" onClick={onClose}>Consultations</Link>
        <Link href="/courses" onClick={onClose}>Courses</Link>
        <Link href="/numerology-report#order" onClick={onClose}><span>Complete report</span> <Price offer={reportOffer}/></Link>
      </nav>
      <div className="fx-foot">
        {sale.showCountdown && <span className="fx-ends">Ends in <strong>{left(sale.endsAt, now)}</strong></span>}
        <Link className="fx-cta" href="/consultations" onClick={onClose}>Book a consultation</Link>
        <Link className="fx-alt" href="/courses" onClick={onClose}>Explore courses</Link>
        <button type="button" className="fx-no" onClick={onClose}>No thanks</button>
      </div>
    </div>
  </dialog></LocalizedContent>;
}
