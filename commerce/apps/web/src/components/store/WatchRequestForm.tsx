'use client';
import Link from 'next/link';
import {useState} from 'react';
import {post} from '@/lib/client';
import {tenDigits} from './AddressFields';

const BUDGETS = [['UNDER_10K', 'Under ₹10,000'], ['10K_25K', '₹10,000 – ₹25,000'], ['25K_50K', '₹25,000 – ₹50,000'], ['50K_1L', '₹50,000 – ₹1,00,000'], ['ABOVE_1L', 'Above ₹1,00,000'], ['UNSURE', 'Not sure yet']];
const CONSENT = 'watch-v1';

/** Request form for a made-to-order watch. After sending, it shows the reference and the private status link. */
export function WatchRequestForm() {
  const [f, setF] = useState({name: '', email: '', phone: '', preferredStyle: '', budgetBand: 'UNSURE', requirements: '', dateOfBirth: '', consent: false});
  const [done, setDone] = useState<{referenceCode: string; accessToken: string} | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value});
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post<{referenceCode: string; accessToken: string}>('/custom-requests', {requestType: 'WRISTWATCH', ...f, phone: tenDigits(f.phone), consentVersion: CONSENT});
    setBusy(false);
    if (r.ok) { localStorage.setItem(`sc_req_${r.data.referenceCode}`, r.data.accessToken); setDone(r.data); } else setErr(r.error.message);
  }
  if (done) return (
    <div className="card step" role="status">
      <h2>We have your request</h2>
      <p>Your reference is <b>{done.referenceCode}</b>. We have emailed it to you with a link to follow it.</p>
      <p>We read your numbers, then send a written quotation. Nothing is charged before you accept it.</p>
      <Link className="btn light" href={`/custom-wristwatch/status?ref=${done.referenceCode}&t=${encodeURIComponent(done.accessToken)}`}>See my request</Link>
    </div>
  );
  return (
    <form onSubmit={submit} className="card step">
      <div className="g2">
        <div className="field"><label htmlFor="n">Full name</label><input id="n" className="in" autoComplete="name" value={f.name} onChange={set('name')} required /></div>
        <div className="field"><label htmlFor="d">Date of birth</label><input id="d" className="in" type="date" value={f.dateOfBirth} onChange={set('dateOfBirth')} required /></div>
        <div className="field"><label htmlFor="p">WhatsApp number</label><input id="p" className="in" type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} required /></div>
        <div className="field"><label htmlFor="e">Email</label><input id="e" className="in" type="email" autoComplete="email" value={f.email} onChange={set('email')} required /></div>
        <div className="field"><label htmlFor="s">Look you like</label><input id="s" className="in" placeholder="Two-tone, green dial" value={f.preferredStyle} onChange={set('preferredStyle')} required /></div>
        <div className="field"><label htmlFor="b">Budget</label><select id="b" className="in" value={f.budgetBand} onChange={set('budgetBand')}>{BUDGETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      <div className="field"><label htmlFor="r">Who is it for, and what should it help with?</label><textarea id="r" className="in" value={f.requirements} onChange={set('requirements')} required /></div>
      <label className="tick"><input type="checkbox" checked={f.consent} onChange={set('consent')} required /><span>You may use these details to prepare my quotation (<Link href="/policies/privacy-policy">privacy policy</Link>).</span></label>
      {err && <p className="note bad" role="alert">{err}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'Sending…' : 'Ask for my quotation'}</button>
      <p className="hint" style={{textAlign: 'center'}}>Your birth date is stored encrypted, and only the team preparing your quotation sees it.</p>
    </form>
  );
}
