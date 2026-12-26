'use client';
import {useEffect, useState} from 'react';
import Link from 'next/link';
import {get, post} from '@/lib/client';
import {tenDigits} from './AddressFields';

type Options = {topics: {id: string; label: string; description: string}[]; note: string};
/** The guidance request: topic, contact details and message. */
export function ConsultationForm() {
  const [opts, setOpts] = useState<Options | null>(null);
  const [f, setF] = useState({topic: '', name: '', email: '', phone: '', message: '', consent: false});
  const [state, setState] = useState('');
  useEffect(() => { void get<Options>('/consultation/options').then((r) => r.ok && setOpts(r.data)); }, []);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const r = await post('/consultation/enquiries', {...f, phone: tenDigits(f.phone) || undefined, consentVersion: 'consult-v1'});
    setState(r.ok ? 'sent' : r.error.message);
  }
  if (state === 'sent') return <div className="card step" role="status"><h2>Thank you</h2><p>We have your message and will reply soon by email or WhatsApp.</p></div>;
  // No topics set up in the back office: the page's WhatsApp button is the way to ask.
  if (opts && !opts.topics.length) return opts.note ? <p className="note info">{opts.note}</p> : null;
  return (
    <form className="card step" onSubmit={send}>
      <div className="field"><label htmlFor="t">What is it about?</label><select id="t" className="in" value={f.topic} onChange={(e) => setF({...f, topic: e.target.value})} required><option value="">Choose…</option>{opts?.topics.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</select></div>
      <div className="field"><label htmlFor="n">Full name</label><input id="n" className="in" autoComplete="name" value={f.name} onChange={(e) => setF({...f, name: e.target.value})} required /></div>
      <div className="g2">
        <div className="field"><label htmlFor="p">WhatsApp number <span className="hint">(optional)</span></label><input id="p" className="in" type="tel" autoComplete="tel" value={f.phone} onChange={(e) => setF({...f, phone: e.target.value})} /></div>
        <div className="field"><label htmlFor="e">Email</label><input id="e" className="in" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({...f, email: e.target.value})} required /></div>
      </div>
      <div className="field"><label htmlFor="m">Your message</label><textarea id="m" className="in" value={f.message} onChange={(e) => setF({...f, message: e.target.value})} required /></div>
      <label className="tick"><input type="checkbox" checked={f.consent} onChange={(e) => setF({...f, consent: e.target.checked})} required /><span>You may contact me about this (<Link href="/policies/privacy-policy">privacy policy</Link>).</span></label>
      {opts?.note && <p className="hint">{opts.note}</p>}
      {state && <p className="note bad" role="alert">{state}</p>}
      <button className="btn block">Send</button>
    </form>
  );
}
