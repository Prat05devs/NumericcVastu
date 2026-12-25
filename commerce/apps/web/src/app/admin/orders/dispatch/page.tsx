'use client';
import Link from 'next/link';
import {useState} from 'react';
import {findCourier, type Courier, type SheetMatch, type SheetRowState, type TrackingSheet} from '@sc/contracts';
import {Loading, useResource} from '@/components/admin/kit';
import {Badge} from '@/components/ui/badge';
import {get, post} from '@/lib/client';
import {readTrackingSheet} from '@/lib/sheet';

type Setup = {couriers: Courier[]; waiting: number; emailOn: boolean};
type Line = SheetMatch & Omit<TrackingSheet['rows'][number], 'orderCode'> & {send: boolean; result?: {ok: boolean; message: string}};
type Tone = 'success' | 'warning' | 'destructive' | 'muted';
const STATE: Record<SheetRowState, [string, Tone]> = {
  READY: ['Ready to send', 'success'], CHECK_NAME: ['Different name: tick it only if this is the same buyer', 'warning'], NOT_FOUND: ['No paid order is waiting for this phone number', 'destructive'],
  SEVERAL: ['This buyer has more than one order: add an “Order number” column', 'destructive'], SENT: ['Already sent earlier', 'muted'], INCOMPLETE: ['Phone or tracking ID is missing', 'destructive'], REPEATED: ['The same order or tracking ID is in the sheet twice', 'destructive'],
};
const canSend = (l: Line) => l.orderId !== null && (l.state === 'READY' || l.state === 'CHECK_NAME') && !l.result?.ok;

/** The supplier's tracking sheet → matched to orders → one click marks them shipped and emails every buyer. */
export default function SendTrackingIds() {
  const {data: setup, error: setupError, loading, reload} = useResource<Setup>('/admin/dispatch');
  const [courier, setCourier] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const courierOf = (l: Line) => (l.courier ? findCourier(setup?.couriers ?? [], l.courier)?.name ?? l.courier : courier);
  const chosen = lines.filter((l) => l.send && canSend(l));
  const sent = lines.filter((l) => l.result?.ok).length;

  async function choose(file: File | undefined) {
    setLines([]); setError('');
    if (!file) return;
    setBusy('Reading the sheet…');
    const sheet = await readTrackingSheet(file);
    if ('error' in sheet) setError(sheet.error);
    else {
      const r = await post<SheetMatch[]>('/admin/dispatch/check', sheet);
      if (r.ok) setLines(r.data.map((m) => ({...sheet.rows[m.row]!, ...m, send: m.state === 'READY'}))); else setError(r.error.message);
    }
    setBusy('');
  }
  async function send() {
    setBusy('Sending…'); setError('');
    const r = await post<{orderId: string; ok: boolean; message: string}[]>('/admin/dispatch', {parcels: chosen.map((l) => ({orderId: l.orderId, courier: courierOf(l), trackingNo: l.trackingNo}))});
    if (r.ok) { setLines((all) => all.map((l) => { const result = r.data.find((x) => x.orderId === l.orderId && l.send); return result ? {...l, result} : l; })); void reload(); } else setError(r.error.message);
    setBusy('');
  }
  async function download() {
    const r = await get<string>('/admin/dispatch/orders.csv');
    if (!r.ok) return setError(r.error.message);
    const url = URL.createObjectURL(new Blob([r.data], {type: 'text/csv'}));
    Object.assign(document.createElement('a'), {href: url, download: `orders-to-send-${new Date().toISOString().slice(0, 10)}.csv`}).click();
    URL.revokeObjectURL(url);
  }

  if (!setup) return <Loading error={setupError} loading={loading} />;
  return (
    <div className="stack">
      <h1>Send tracking IDs</h1>
      {!setup.emailOn && <div className="alert bad" role="alert">Email is switched off on the server, so buyers would not receive anything. Ask your developer to set MAIL_DRIVER and SMTP_URL first.</div>}
      <section className="card stack" style={{maxWidth: 760}}>
        <h2>1. Give the supplier the orders</h2>
        <p className="small muted">Orders waiting to be sent: <strong>{setup.waiting}</strong>. The sheet has each buyer’s name, phone, address and items, with empty columns for the courier and tracking ID.</p>
        <div><button className="btn ghost" onClick={() => void download()} disabled={!setup.waiting}>Download orders to send</button></div>
      </section>
      <section className="card stack" style={{maxWidth: 760}}>
        <h2>2. Upload the sheet with tracking IDs</h2>
        <p className="small muted">CSV or Excel, with a heading row. It needs the buyer’s name, phone and tracking ID. Nothing is sent until you press the button below.</p>
        <label>Tracking sheet<input type="file" accept=".csv,.xls,.xlsx,text/csv" disabled={Boolean(busy)} onChange={(e) => void choose(e.target.files?.[0])} /></label>
        <label>Courier, for rows that don’t name one<select value={courier} onChange={(e) => setCourier(e.target.value)}><option value="">Choose</option>{setup.couriers.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}</select></label>
        {error && <p className="err" role="alert">{error}</p>}
        {busy && <p className="small muted" role="status">{busy}</p>}
      </section>
      {lines.length > 0 && (
        <section className="stack">
          <h2>3. Check and send</h2>
          <div className="tablewrap"><table className="data"><thead><tr><th>Send</th><th>Buyer in the sheet</th><th>Order</th><th>Courier</th><th>Tracking ID</th><th>Status</th></tr></thead><tbody>
            {lines.map((l) => {
              const [message, tone]: [string, Tone] = !l.result ? STATE[l.state] : l.result.ok ? ['Sent', 'success'] : [l.result.message, 'destructive'];
              return (
                <tr key={l.row}>
                  <td data-label="Send"><input type="checkbox" aria-label={`Send to ${l.name || l.phone}`} checked={l.send && canSend(l)} disabled={!canSend(l) || Boolean(busy)} onChange={(e) => setLines((all) => all.map((x) => (x.row === l.row ? {...x, send: e.target.checked} : x)))} /></td>
                  <td data-label="Buyer in the sheet">{l.name || '—'}<br /><span className="small muted">{l.phone}</span></td>
                  <td data-label="Order">{l.orderId ? <Link href={`/admin/orders/${l.orderId}`}>{l.orderCode}</Link> : '—'}{l.buyer && <><br /><span className="small muted">{l.buyer}</span></>}</td>
                  <td data-label="Courier">{courierOf(l) || <span className="err">Choose above</span>}</td>
                  <td data-label="Tracking ID">{l.trackingNo || '—'}</td>
                  <td data-label="Status"><Badge variant={tone} className="whitespace-normal">{message}</Badge></td>
                </tr>);
            })}
          </tbody></table></div>
          <div className="row"><button className="btn" onClick={() => void send()} disabled={Boolean(busy) || !chosen.length || chosen.some((l) => !courierOf(l))}>{chosen.length === 1 ? 'Email 1 buyer' : `Email ${chosen.length} buyers`}</button>{sent > 0 && <span className="ok" role="status">Sent: {sent}. Each buyer gets the courier’s name, tracking ID and tracking link by email.</span>}</div>
        </section>
      )}
    </div>
  );
}
