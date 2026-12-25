'use client';
import {useState} from 'react';
import {post} from '@/lib/client';
import {date, dateTime, label} from '@/lib/format';
import {tokenHeader} from '@/lib/orders';

export type TrackingView = {orderCode: string; status: string; statusLabel: string; arrives: {from: string; to: string} | null; items: {title: string; qty: number}[]; steps: {key: string; label: string; at: string | null; done: boolean}[]; shipments: {courier: string; trackingNo: string; status: string; expectedBy: string | null; deliveredAt: string | null; trackingUrl: string | null; scans: {status: string; at: string; location: string | null; description: string | null}[]}[]; feedback: {canGive: boolean; given: {rating: number} | null}};

/** Where an order is: the steps so far, when it should arrive, the courier's tracking ID, and, once it has come, how it went. */
export function Tracking({t, orderId, token}: {t: TrackingView; orderId?: string; token?: string | null}) {
  return (
    <>
      <ol className="timeline" aria-label="Order progress">
        {t.steps.map((s, i) => (
          <li key={s.key} className={`tl${s.done ? ' done' : i === 0 || t.steps[i - 1]!.done ? ' now' : ''}`}>
            <i aria-hidden="true">{s.done ? '✓' : i + 1}</i>
            <div><b>{s.label}</b>{s.key.includes('ship') && <span>{t.shipments.length ? 'Follow it with the tracking ID below.' : 'We email you the courier’s name and your tracking ID.'}</span>}</div>
            {s.at ? <time>{date(s.at)}</time> : <span />}
          </li>
        ))}
      </ol>
      {t.arrives && <p className="note info">Expected between <b>{date(t.arrives.from)}</b> and <b>{date(t.arrives.to)}</b>.</p>}
      {t.shipments.map((s) => (
        <div key={s.trackingNo} className="note info">
          Sent with <b>{s.courier}</b> · Tracking ID <b>{s.trackingNo}</b>{s.trackingUrl && <> · <a className="lnk" href={s.trackingUrl} target="_blank" rel="noopener noreferrer">Track on {s.courier}</a></>}
          {s.scans.length > 0 && <ul className="scans">{[...s.scans].reverse().map((e, i) => <li key={i}>{dateTime(e.at)}: {[label(e.status), e.location, e.description].filter(Boolean).join(', ')}</li>)}</ul>}
        </div>
      ))}
      {orderId && t.feedback.canGive && <Feedback orderId={orderId} token={token ?? null} />}
      {t.feedback.given && <p className="note ok">Thank you for rating the delivery ({t.feedback.given.rating}/5).</p>}
    </>
  );
}

function YesNo({question, value, onChange}: {question: string; value: boolean | null; onChange: (v: boolean) => void}) {
  return <div className="between"><span>{question}</span><div className="sw" role="group" aria-label={question}><button type="button" aria-pressed={value === true} onClick={() => onChange(true)}>Yes</button><button type="button" aria-pressed={value === false} onClick={() => onChange(false)}>No</button></div></div>;
}
function Feedback({orderId, token}: {orderId: string; token: string | null}) {
  const [rating, setRating] = useState(0);
  const [onTime, setOnTime] = useState<boolean | null>(null);
  const [packagingOk, setPackagingOk] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'idle' | 'sent' | string>('idle');
  async function send(e: React.FormEvent) {
    e.preventDefault();
    const r = await post(`/orders/${orderId}/delivery-feedback`, {rating, ...(onTime !== null && {onTime}), ...(packagingOk !== null && {packagingOk}), ...(comment && {comment})}, tokenHeader(token));
    setState(r.ok ? 'sent' : r.error.message);
  }
  if (state === 'sent') return <p className="note ok">Thank you. Your feedback helps us choose better couriers.</p>;
  return (
    <form className="feedback" onSubmit={send}>
      <h2>How was the delivery?</h2>
      <div className="sw" role="group" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} out of 5`} aria-pressed={rating === n} onClick={() => setRating(n)}>{n} ★</button>)}</div>
      <YesNo question="Arrived on time?" value={onTime} onChange={setOnTime} />
      <YesNo question="Packed well?" value={packagingOk} onChange={setPackagingOk} />
      <div className="field"><label htmlFor="fb">Anything else? (optional)</label><textarea id="fb" className="in" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} /></div>
      {state !== 'idle' && <p className="hint err" role="alert">{state}</p>}
      <button className="btn" disabled={!rating}>Send feedback</button>
    </form>
  );
}
