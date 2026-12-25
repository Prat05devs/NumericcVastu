'use client';
import {useEffect, useState} from 'react';
import {SITE_FIGURES, type SiteFigures} from '@sc/contracts';
import {Loading, useResource} from '@/components/admin/kit';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {call} from '@/lib/client';

const digits = (text: string) => text.replace(/\D/g, '');
const grouped = (n: number) => n.toLocaleString('en-US');

/** The numbers numericcvaastu.com shows (followers, views, podcasts…), so the team can keep them current without a developer. */
export default function WebsiteNumbers() {
  const {data, error, loading, reload} = useResource<SiteFigures>('/admin/site-figures');
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<{ok: boolean; text: string} | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setTyped(Object.fromEntries(SITE_FIGURES.map((f) => [f.key, String(data[f.key] ?? f.initial)]))); }, [data]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setErrors({}); setNote(null);
    // Only numbers that differ from the website's own default, or were saved before, are stored.
    const changed = SITE_FIGURES.filter((f) => data?.[f.key] !== undefined || typed[f.key] !== String(f.initial));
    setBusy(true);
    const r = await call('PUT', '/admin/site-figures', Object.fromEntries(changed.map((f) => [f.key, Number(typed[f.key])])));
    setBusy(false);
    if (r.ok) { reload(); setNote({ok: true, text: 'Saved. The website shows the new numbers within about a minute.'}); return; }
    if (Array.isArray(r.error.details)) setErrors(Object.fromEntries((r.error.details as {path: string; message: string}[]).map((d) => [d.path, d.message])));
    setNote({ok: false, text: r.error.message});
  }

  return <>
    <div><h2 className="m-0 text-[26px] font-extrabold text-deep">Website numbers</h2><p className="m-0 max-w-[70ch] text-muted-foreground">The numbers people see on numericcvaastu.com. Type the current number and save. Views, followers and consultations then keep counting up on the visitor’s screen, starting from the number you saved.</p></div>
    <Loading error={error} loading={loading} />
    {data && <form onSubmit={save} className="rounded-2xl border bg-card p-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {SITE_FIGURES.map((f) => {
          const value = typed[f.key] ?? '';
          return <div key={f.key}>
            <label htmlFor={`fig-${f.key}`} className="mb-1.5 block font-bold">{f.label}</label>
            <Input id={`fig-${f.key}`} inputMode="numeric" autoComplete="off" required maxLength={12} value={value} onChange={(e) => { setTyped((t) => ({...t, [f.key]: digits(e.target.value)})); setNote(null); }} aria-describedby={`fig-${f.key}-hint`} aria-invalid={errors[f.key] ? true : undefined} />
            <p id={`fig-${f.key}-hint`} className="m-0 mt-1 text-xs text-muted-foreground">{value && <>Shown as <b className="tabular-nums text-foreground">{grouped(Number(value))}{'exact' in f ? '' : '+'}</b>. </>}{f.where}.</p>
            {errors[f.key] && <p className="m-0 mt-1 text-xs font-semibold text-destructive" role="alert">{errors[f.key]}</p>}
          </div>;
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-3"><Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save numbers'}</Button>{note && <p className={note.ok ? 'm-0 font-semibold text-[#1f7a45]' : 'm-0 font-semibold text-destructive'} role="status">{note.text}</p>}</div>
    </form>}
  </>;
}
