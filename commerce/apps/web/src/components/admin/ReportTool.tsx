'use client';
import {useState} from 'react';
import {FileDown, FileText, Heart, MessageCircle, RotateCcw, CalendarDays, Smartphone, Signature, X, type LucideIcon} from 'lucide-react';
import {call} from '@/lib/client';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Input} from '@/components/ui/input';

export type ReportLinks = {view: {en: string; hi: string}; download: {en: string; hi: string}; customerLink: string};
const digits = (phone = '') => phone.replace(/\D/g, '');
/** WhatsApp needs the country code: a bare 10-digit number is Indian. Without a number, WhatsApp asks whom to send to. */
export const waLink = (phone: string, text = '') => { const d = digits(phone); return `https://wa.me/${d.length === 10 ? `91${d}` : d}${text ? `?text=${encodeURIComponent(text)}` : ''}`; };
const today = () => new Date().toISOString().slice(0, 10);

type Field = {name: string; label: string; hint?: string; optional?: boolean} & ({type: 'text' | 'tel'; placeholder?: string; list?: boolean} | {type: 'date'} | {type: 'select'; options: [string, string][]});
const name = (label = 'Full name', key = 'name'): Field => ({name: key, label, type: 'text', placeholder: 'As they write it, in English letters'});
const dob = (label = 'Date of birth', key = 'dob'): Field => ({name: key, label, type: 'date'});
const phone: Field = {name: 'phone', label: 'Phone number to analyse', type: 'tel', placeholder: '9876543210'};
const gender = (label = 'Gender (for Kua number)', key = 'gender'): Field => ({name: key, label, type: 'select', optional: true, options: [['', 'Skip Kua'], ['male', 'Male'], ['female', 'Female']]});
const fullDetails: Field[] = [name(), phone, dob(), gender(),
  {name: 'relationshipStatus', label: 'Relationship context (optional)', type: 'select', optional: true, options: [['unspecified', 'Show both possibilities'], ['single', 'Single · open to a connection'], ['developing', 'Getting to know someone'], ['committed', 'In a committed relationship']]},
  {...dob('Second person’s date of birth (optional)', 'partnerDob'), optional: true}];

export type ReportKey = 'complete' | 'year-2027' | 'name' | 'mobile' | 'compatibility';
/** The reports staff can make. The keys are the website's (src/lib/report/models). `what` completes "here is your …" in the WhatsApp message. */
export const REPORT_TOOLS: Record<ReportKey, {title: string; text: string; what: string; icon: LucideIcon; ready: boolean; fields: Field[]}> = {
  complete: {title: 'Complete numerology report', text: 'All 19 chapters: grids, name and phone, career, love, six years ahead, remedies and an action plan.', what: 'numerology report', icon: FileText, ready: true, fields: fullDetails},
  'year-2027': {title: 'How your 2027 will be', text: 'Personal year, relationship, career, business and money in 2027, with a remedy for every problem and a plan by quarter.', what: '2027 report', icon: CalendarDays, ready: false, fields: fullDetails},
  name: {title: 'Name numerology', text: 'The name number, how it matches the birth numbers, what is going wrong, its remedies and a spelling guide.', what: 'name numerology report', icon: Signature, ready: false,
    fields: [name(), dob(), {name: 'otherNames', label: 'Other spellings to compare (optional)', type: 'text', list: true, optional: true, placeholder: 'Meeraa Gupta, Mira Gupta', hint: 'Up to 5, separated by commas'}]},
  mobile: {title: 'Mobile number numerology', text: 'The total, every digit combination (benefic, neutral or malefic), remedies and how to choose a better number.', what: 'mobile number report', icon: Smartphone, ready: false,
    fields: [name(), phone, dob(), {name: 'otherPhones', label: 'Other numbers to compare (optional)', type: 'text', list: true, optional: true, placeholder: '9812345678, 9999912345', hint: 'Up to 10, separated by commas. The report lists the best one first.'}]},
  compatibility: {title: 'Marriage compatibility', text: 'Two charts side by side: where they match, where they clash, remedies for the couple and the next five years.', what: 'marriage compatibility report', icon: Heart, ready: false,
    fields: [name('First person’s full name'), name('Second person’s full name', 'partnerName'), dob('First person’s date of birth'), dob('Second person’s date of birth', 'partnerDob'), gender('First person’s gender (for Kua)'), gender('Second person’s gender (for Kua)', 'partnerGender'),
      {name: 'stage', label: 'Where they are now', type: 'select', options: [['considering', 'Considering marriage'], ['married', 'Already married']]}]},
};

function FieldInput({field: f}: {field: Field}) {
  return <label className="grid content-start gap-1.5 text-sm font-semibold">{f.label}
    {f.type === 'select' ? <select name={f.name} defaultValue={f.options[0]![0]}>{f.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select>
      : f.type === 'date' ? <Input name={f.name} type="date" required={!f.optional} min="1900-01-01" max={today()} />
        : <Input name={f.name} type={f.type} required={!f.optional} autoComplete="off" placeholder={f.placeholder} maxLength={f.list ? 300 : f.type === 'tel' ? 20 : 80} {...(f.type === 'tel' ? {inputMode: 'tel', pattern: '\\+?[\\d\\s\\-]{6,20}'} : {})} />}
    {f.hint && <span className="text-xs font-normal text-muted-foreground">{f.hint}</span>}
  </label>;
}

/**
 * Makes one of the reports free of charge: fill in the details, then download the PDF (English or Hindi) or send the
 * link on WhatsApp. Nothing is charged and nothing is added to the bookings or sales figures.
 */
export function ReportTool({report, onClose}: {report: ReportKey; onClose: () => void}) {
  const tool = REPORT_TOOLS[report];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [made, setMade] = useState<{links: ReportLinks; name: string; phone: string} | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setBusy(true); setError('');
    const r = await call<ReportLinks>('POST', '/admin/bookings/gift-report', {report, ...f});
    setBusy(false);
    if (r.ok) setMade({links: r.data, name: [f.name, f.partnerName].filter(Boolean).join(' & '), phone: f.phone ?? ''});
    else setError(r.error.message);
  }

  return <Card className="w-full">
    <CardHeader>
      <CardTitle>{tool.title}</CardTitle>
      <CardDescription>Free of charge. Enter the details and download the report. It is not added to bookings or sales.</CardDescription>
    </CardHeader>
    <CardContent>
      {made && <div className="grid gap-3" role="status">
        <p className="m-0">The report for <b>{made.name}</b> is ready. The PDF takes about 20 seconds to prepare the first time.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" asChild><a href={made.links.download.en}><FileDown /> Download · English</a></Button>
          <Button size="sm" asChild><a href={made.links.download.hi}><FileDown /> Download · हिंदी</a></Button>
          <Button variant="whatsapp" size="sm" asChild><a href={waLink(made.phone, `Namaste ${made.name}, here is your ${tool.what} from NumericcVaastu, with our compliments: ${made.links.customerLink}`)} target="_blank" rel="noopener noreferrer"><MessageCircle /> Send link on WhatsApp</a></Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setMade(null)}><RotateCcw /> Change details or make another</Button>
          <Button variant="ghost" size="sm" onClick={onClose}><X /> Close</Button>
        </div>
      </div>}
      {/* Kept on the page while the links show, so the same details can be corrected and used again. */}
      <form onSubmit={submit} className="grid gap-4" hidden={Boolean(made)}>
        <div className="grid gap-4 sm:grid-cols-2">{tool.fields.map((field) => <FieldInput key={field.name} field={field} />)}</div>
        {error && <p className="m-0 text-sm font-semibold text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}><FileText /> {busy ? 'Preparing…' : 'Make the report'}</Button>
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </CardContent>
  </Card>;
}
