'use client';
import {useState} from 'react';
import {Download, Printer} from 'lucide-react';
import type {SalesReport} from '@sc/contracts';
import {useResource, Loading} from '@/components/admin/kit';
import {Stat} from '@/components/admin/Stat';
import {Badge} from '@/components/ui/badge';
import {Button} from '@/components/ui/button';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Input} from '@/components/ui/input';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {Tabs, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {inr, usd} from '@/lib/format';

const KIND: Record<string, string> = {course: 'Course', consultation: 'Consultation', report: 'Report', shop: 'Crystal shop'};
const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const money = (minor: string, currency: string) => (currency === 'USD' ? usd(minor) : inr(minor));
const minus = (a: string, b: string) => String(BigInt(a) - BigInt(b));
const day = (d: string, style: Intl.DateTimeFormatOptions = {day: 'numeric', month: 'short', year: 'numeric'}) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', {...style, timeZone: 'UTC'});

/** The dates behind each button, as India-time calendar days. Weeks run Monday to Sunday. */
const PERIODS = ['This week', 'Last week', 'This month', 'Last month', 'This year'] as const;
function period(name: (typeof PERIODS)[number]): {from: string; to: string} {
  const today = new Date(iso(new Date(Date.now() + 5.5 * 3_600_000)));
  const y = today.getUTCFullYear(), m = today.getUTCMonth();
  const monday = new Date(today.getTime() - ((today.getUTCDay() + 6) % 7) * DAY);
  switch (name) {
    case 'This week': return {from: iso(monday), to: iso(today)};
    case 'Last week': return {from: iso(new Date(monday.getTime() - 7 * DAY)), to: iso(new Date(monday.getTime() - DAY))};
    case 'This month': return {from: iso(new Date(Date.UTC(y, m, 1))), to: iso(today)};
    case 'Last month': return {from: iso(new Date(Date.UTC(y, m - 1, 1))), to: iso(new Date(Date.UTC(y, m, 0)))};
    case 'This year': return {from: iso(new Date(Date.UTC(y, 0, 1))), to: iso(today)};
  }
}

/** Weekly, monthly or any-dates sales: courses, consultations, reports and crystal shop orders, on screen, as a PDF or in Excel. */
export default function Reports() {
  const [range, setRange] = useState(() => period('This month'));
  const chosen = PERIODS.find((p) => { const r = period(p); return r.from === range.from && r.to === range.to; }) ?? '';
  const query = `from=${range.from}&to=${range.to}`;
  const {data, error, loading} = useResource<SalesReport>(range.from && range.to ? `/admin/reports/sales?${query}` : null);
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="m-0 text-[26px] font-extrabold text-deep">Sales report</h2>
        <p className="m-0 max-w-[75ch] text-muted-foreground">{range.from && range.to ? `${day(range.from)} to ${day(range.to)}. ` : ''}Paid courses, consultations, reports and crystal shop orders, by the day the money came in (India time).</p>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="outline" onClick={() => window.print()} disabled={!data?.totals.length}><Printer /> Print or save as PDF</Button>
        {data?.totals.length ? <Button asChild><a href={`/api/v1/admin/reports/sales?${query}&format=csv`} download><Download /> Download for Excel</a></Button> : <Button disabled><Download /> Download for Excel</Button>}
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <Tabs value={chosen} onValueChange={(v) => setRange(period(v as (typeof PERIODS)[number]))}><TabsList className="h-auto flex-wrap justify-start">{PERIODS.map((p) => <TabsTrigger key={p} value={p}>{p}</TabsTrigger>)}</TabsList></Tabs>
      <label className="flex items-center gap-2 text-sm font-semibold">From <Input type="date" className="w-[160px]" value={range.from} max={range.to} onChange={(e) => setRange({...range, from: e.target.value})} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold">to <Input type="date" className="w-[160px]" value={range.to} min={range.from} onChange={(e) => setRange({...range, to: e.target.value})} /></label>
    </div>
    <Loading error={error} loading={loading && !data} />
    {data && !error && (data.totals.length ? <Report data={data} /> : <Card><CardContent className="grid gap-1 py-10 text-center"><b className="text-lg text-deep">No paid sales in these dates</b><span className="text-muted-foreground">Choose Last month or This year, or pick your own dates. Bookings that were started but not paid are under Website bookings.</span></CardContent></Card>)}
  </>;
}

function Report({data}: {data: SalesReport}) {
  const mixed = data.totals.length > 1;
  return <>
    {data.totals.map((t) => <div key={t.currency} className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 print:grid-cols-4">
      <Stat label={mixed ? `Sales in ${t.currency === 'INR' ? 'rupees' : 'dollars'}` : 'Paid sales'} value={t.sales.toLocaleString('en-IN')} foot={`${money(String((BigInt(t.receivedMinor) / BigInt(t.sales) / 100n) * 100n), t.currency)} each on average`} />
      <Stat label="Money received" value={money(t.receivedMinor, t.currency)} foot="Before any refunds" />
      <Stat label="Refunded" value={money(t.refundedMinor, t.currency)} foot={`${money(minus(t.receivedMinor, t.refundedMinor), t.currency)} kept`} />
      <Stat label="Discounts given" value={money(t.discountMinor, t.currency)} foot="Sales and coupons" />
    </div>)}
    <Figures title="What sold" about="Biggest first." first="Item" rows={data.items.map((i) => ({...i, key: `${i.currency}${i.kind}${i.name}`, label: <span className="inline-flex flex-wrap items-center gap-2">{i.name}<Badge variant="muted">{KIND[i.kind] ?? i.kind}</Badge></span>}))} />
    <Figures title="Day by day" about="Days without a sale are not listed." first="Day" rows={data.days.map((d) => ({...d, key: d.day + d.currency, label: day(d.day, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'})}))} />
  </>;
}

function Figures({title, about, first, rows}: {title: string; about: string; first: string; rows: (SalesReport['totals'][number] & {key: string; label: React.ReactNode})[]}) {
  return <Card>
    <CardHeader><CardTitle className="text-lg">{title}</CardTitle><CardDescription>{about}</CardDescription></CardHeader>
    <CardContent><Table>
      <TableHeader><TableRow><TableHead>{first}</TableHead>{['Sales', 'Discounts', 'Refunded', 'Received'].map((h) => <TableHead key={h} className="text-right">{h}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{rows.map((r) => <TableRow key={r.key}>
        <TableCell label={first} className="font-semibold">{r.label}</TableCell>
        <TableCell label="Sales" className="text-right tabular-nums">{r.sales}</TableCell>
        <TableCell label="Discounts" className="text-right tabular-nums">{money(r.discountMinor, r.currency)}</TableCell>
        <TableCell label="Refunded" className="text-right tabular-nums">{money(r.refundedMinor, r.currency)}</TableCell>
        <TableCell label="Received" className="text-right font-bold tabular-nums">{money(r.receivedMinor, r.currency)}</TableCell>
      </TableRow>)}</TableBody>
    </Table></CardContent>
  </Card>;
}
