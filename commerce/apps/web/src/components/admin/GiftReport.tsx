'use client';
import {useState} from 'react';
import {FileDown, Gift, MessageCircle, X} from 'lucide-react';
import {call} from '@/lib/client';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Input} from '@/components/ui/input';

export type ReportLinks = {view: {en: string; hi: string}; download: {en: string; hi: string}; customerLink: string};
const digits = (phone = '') => phone.replace(/\D/g, '');
/** WhatsApp needs the country code: a bare 10-digit number is Indian. */
export const waLink = (phone: string, text = '') => { const d = digits(phone); return `https://wa.me/${d.length === 10 ? `91${d}` : d}${text ? `?text=${encodeURIComponent(text)}` : ''}`; };
const today = () => new Date().toISOString().slice(0, 10);

/**
 * A free complete report the owner gives as a gift: fill in the person's details, then download the PDF (English or
 * Hindi) or send them the link on WhatsApp. Nothing is charged and nothing is added to the bookings or sales figures.
 */
export function GiftReport({onClose}: {onClose: () => void}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<{links: ReportLinks; name: string; phone: string} | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError('');
    const r = await call<ReportLinks>('POST', '/admin/bookings/gift-report', f);
    setBusy(false);
    if (r.ok) setMade({links: r.data, name: f.name ?? '', phone: f.phone ?? ''});
    else setError(r.error.message);
  }

  return <Card className="w-full">
    <CardHeader>
      <CardTitle>Gift a complete report</CardTitle>
      <CardDescription>Free of charge. Enter the person’s details and download their report. Gifts are not added to bookings or sales.</CardDescription>
    </CardHeader>
    <CardContent>
      {made ? <div className="grid gap-3">
        <p className="m-0">The report for <b>{made.name}</b> is ready. The PDF takes about 20 seconds to prepare the first time.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild><a href={made.links.download.en}><FileDown /> Download · English</a></Button>
          <Button size="sm" asChild><a href={made.links.download.hi}><FileDown /> Download · हिंदी</a></Button>
          {digits(made.phone).length >= 10 && <Button variant="whatsapp" size="sm" asChild><a href={waLink(made.phone, `Namaste ${made.name}, here is your numerology report from NumericcVaastu, with our compliments: ${made.links.customerLink}`)} target="_blank" rel="noopener noreferrer"><MessageCircle /> Send link on WhatsApp</a></Button>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setMade(null)}><Gift /> Make another</Button>
          <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
        </div>
      </div> : <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-semibold">Full name<Input name="name" required maxLength={80} autoComplete="off" placeholder="As they write it, in English letters" /></label>
          <label className="grid gap-1.5 text-sm font-semibold">Phone number to analyse<Input name="phone" type="tel" inputMode="tel" required maxLength={20} pattern="\+?[\d\s\-]{6,20}" autoComplete="off" placeholder="9876543210" /></label>
          <label className="grid gap-1.5 text-sm font-semibold">Date of birth<Input name="dob" type="date" required min="1900-01-01" max={today()} /></label>
          <label className="grid gap-1.5 text-sm font-semibold">Gender (for Kua number)<select name="gender" defaultValue=""><option value="">Skip Kua</option><option value="male">Male</option><option value="female">Female</option></select></label>
          <label className="grid gap-1.5 text-sm font-semibold">Relationship context (optional)<select name="relationshipStatus" defaultValue="unspecified"><option value="unspecified">Show both possibilities</option><option value="single">Single · open to a connection</option><option value="developing">Getting to know someone</option><option value="committed">In a committed relationship</option></select></label>
          <label className="grid gap-1.5 text-sm font-semibold">Second person’s date of birth (optional)<Input name="partnerDob" type="date" min="1900-01-01" max={today()} /></label>
        </div>
        {error && <p className="m-0 text-sm font-semibold text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}><Gift /> {busy ? 'Preparing…' : 'Make the report'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>}
    </CardContent>
  </Card>;
}
