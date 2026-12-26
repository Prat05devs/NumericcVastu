'use client';
import {useState} from 'react';
import {post} from '@/lib/client';
import {Tracking, type TrackingView} from '@/components/store/Tracking';

export default function TrackPage() {
  const [orderCode, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [view, setView] = useState<TrackingView | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    const r = await post<TrackingView>('/track', {orderCode, email});
    setBusy(false);
    if (r.ok) setView(r.data); else { setView(null); setError(r.error.message); }
  }
  return (
    <div className="w narrow">
      <h1 className="disp">Track your order</h1>
      <form className="card step" onSubmit={submit}>
        <div className="field"><label htmlFor="code">Order number</label><input id="code" className="in" placeholder="NVC-XXXXXXXX" value={orderCode} onChange={(e) => setCode(e.target.value)} required /></div>
        <div className="field"><label htmlFor="em">Email used at checkout</label><input id="em" className="in" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        {error && <p className="note bad" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Looking…' : 'Track'}</button>
      </form>
      {view && <section className="card step"><h2>Order {view.orderCode}: {view.statusLabel}</h2><Tracking t={view} /></section>}
    </div>
  );
}
