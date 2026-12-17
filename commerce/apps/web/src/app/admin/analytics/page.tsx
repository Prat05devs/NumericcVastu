'use client';
import {Fragment, useMemo, useState} from 'react';
import {ChevronDown, ChevronRight, MessageCircle, MousePointerClick, Search} from 'lucide-react';
import {FUNNELS, type AnalyticsSummary, type Funnel, type FunnelId} from '@sc/contracts';
import {useResource, Loading} from '@/components/admin/kit';
import {Card, CardContent, CardDescription, CardHeader, CardTitle} from '@/components/ui/card';
import {Badge} from '@/components/ui/badge';
import {Input} from '@/components/ui/input';
import {Tabs, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@/components/ui/table';
import {cn} from '@/lib/utils';

const RANGES: [string, string, number][] = [['today', 'Today', 0], ['7', '7 days', 6], ['30', '30 days', 29], ['90', '90 days', 89]];
const SITES: [string, string][] = [['', 'Both sites'], ['main', 'Website'], ['shop', 'Crystal shop']];
/** Calendar days in India time, as the API counts them. */
const istDay = (offsetDays = 0) => new Date(Date.now() + 5.5 * 3_600_000 - offsetDays * 86_400_000).toISOString().slice(0, 10);
const num = (n: number) => n.toLocaleString('en-IN');
const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '—');
const dayLabel = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});

/** Page views, funnels and blog link clicks from the website and the crystal shop. Anonymous: visits, not people. */
export default function Analytics() {
  const [range, setRange] = useState('7');
  const [site, setSite] = useState('');
  const days = RANGES.find(([v]) => v === range)![2];
  const {data, error, loading} = useResource<AnalyticsSummary>(`/admin/analytics?from=${istDay(days)}&to=${istDay()}${site ? `&site=${site}` : ''}`);
  return <>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="m-0 text-[26px] font-extrabold text-deep">Visitors &amp; funnels</h2>
        <p className="m-0 max-w-[75ch] text-muted-foreground">How many visits each page got, and how far people went towards paying. A visit is one browser tab, so one person on two devices counts twice. No names or contact details are recorded. Numbers refresh every minute.</p>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <Tabs value={range} onValueChange={setRange}><TabsList>{RANGES.map(([v, t]) => <TabsTrigger key={v} value={v}>{t}</TabsTrigger>)}</TabsList></Tabs>
      <Tabs value={site} onValueChange={setSite}><TabsList>{SITES.map(([v, t]) => <TabsTrigger key={v || 'all'} value={v}>{t}</TabsTrigger>)}</TabsList></Tabs>
    </div>
    <Loading error={error} loading={loading && !data} />
    {data && <>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Stat label="Visits" value={num(data.totals.visits)} foot="Browser-tab visits" />
        <Stat label="Page views" value={num(data.totals.views)} foot={data.totals.visits ? `${(data.totals.views / data.totals.visits).toFixed(1)} pages per visit` : 'No visits yet'} />
        <Stat label="On mobile" value={pct(data.devices.find((d) => d.device === 'mobile')?.visits ?? 0, data.devices.reduce((s, d) => s + d.visits, 0))} foot="Share of visits" />
        <Stat label="Top source" value={data.referrers[0]?.host ?? '—'} foot={data.referrers[0] ? `${num(data.referrers[0].visits)} visits from other websites` : 'Direct visits and searches only'} />
      </div>
      {data.daily.length > 1 && <Daily daily={data.daily} />}
      <h3 className="m-0 mt-2 text-xl font-extrabold text-deep">Funnels</h3>
      <p className="m-0 -mt-2 text-sm text-muted-foreground">Visits that reached each step. Some people join part-way (for example straight from a WhatsApp link), so a later step can be higher than an earlier one.</p>
      <div className="grid gap-5 xl:grid-cols-2">{data.funnels.map((f) => <FunnelCard key={f.id} id={f.id} data={f} />)}</div>
      <Blog posts={data.blog} />
      <Pages pages={data.pages} showSite={!site} />
      {data.referrers.length > 0 && <Card>
        <CardHeader><CardTitle className="text-lg">Visits from other websites</CardTitle><CardDescription>Google, Instagram, YouTube and others that sent visitors. Visits typed in directly are not listed.</CardDescription></CardHeader>
        <CardContent><ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2">{data.referrers.map((r) => <li key={r.host} className="flex justify-between gap-3 border-b py-1.5 text-sm"><span className="truncate">{r.host}</span><b className="tabular-nums">{num(r.visits)}</b></li>)}</ul></CardContent>
      </Card>}
    </>}
  </>;
}

function Stat({label, value, foot}: {label: string; value: string; foot: string}) {
  return <Card><CardContent className="grid gap-1 pt-6"><span className="text-sm font-semibold text-muted-foreground">{label}</span><b className="truncate text-[28px] leading-tight font-extrabold text-deep tabular-nums">{value}</b><span className="text-xs text-muted-foreground">{foot}</span></CardContent></Card>;
}

function Daily({daily}: {daily: AnalyticsSummary['daily']}) {
  const max = Math.max(1, ...daily.map((d) => d.visits));
  return <Card>
    <CardHeader><CardTitle className="text-lg">Visits per day</CardTitle><CardDescription>India time.</CardDescription></CardHeader>
    <CardContent>
      <div className="flex h-40 items-end gap-1" role="img" aria-label={`Visits per day, highest ${num(max)}`}>
        {daily.map((d, i) => <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${dayLabel(d.day)}: ${num(d.visits)} visits, ${num(d.views)} page views`}>
          <i className={cn('block w-full max-w-[28px] rounded-t-md rounded-b-sm', i === daily.length - 1 ? 'bg-primary' : 'bg-[#ece3f7]')} style={{height: `${Math.max(3, (d.visits / max) * 100)}%`}} />
          {daily.length <= 31 && <span className="text-[10px] text-muted-foreground">{new Date(`${d.day}T00:00:00`).getDate()}</span>}
        </div>)}
      </div>
    </CardContent>
  </Card>;
}

function FunnelCard({id, data}: {id: FunnelId; data: AnalyticsSummary['funnels'][number]}) {
  const def: Funnel = FUNNELS[id];
  const [open, setOpen] = useState(false);
  const main = def.steps.filter((s) => !s.side);
  const first = data.steps.find((s) => s.key === main[0]!.key)?.visits ?? 0;
  const count = (key: string) => data.steps.find((s) => s.key === key)?.visits ?? 0;
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2 text-lg">{def.label}<Badge variant="muted">{def.site === 'shop' ? 'Crystal shop' : 'Website'}</Badge></CardTitle></CardHeader>
    <CardContent className="grid gap-3">
      <ol className="m-0 grid list-none gap-2.5 p-0">
        {main.map((s, i) => {
          const v = count(s.key), prev = i ? count(main[i - 1]!.key) : v;
          return <li key={s.key} className="grid gap-1">
            <div className="flex items-baseline justify-between gap-3 text-sm"><span><span className="mr-1.5 text-muted-foreground">{i + 1}.</span>{s.label}</span><span className="shrink-0 tabular-nums"><b>{num(v)}</b> <span className="text-xs text-muted-foreground">{i ? `${pct(v, first)} of step 1` : 'visits'}</span></span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#f3eefa]"><i className="block h-full rounded-full bg-primary" style={{width: `${first ? Math.min(100, (v / first) * 100) : 0}%`}} /></div>
            {i > 0 && prev > v && <span className="text-xs text-muted-foreground">{num(prev - v)} left before this step ({pct(prev - v, prev)} of the step above)</span>}
          </li>;
        })}
      </ol>
      {def.steps.filter((s) => s.side).map((s) => <p key={s.key} className="m-0 flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm"><MessageCircle className="size-4 text-primary" aria-hidden="true" />{s.label}: <b className="tabular-nums">{num(count(s.key))}</b></p>)}
      {data.items.length > 0 && <>
        <button type="button" className="flex w-fit items-center gap-1 text-sm font-bold text-primary" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />} By {id === 'shop' ? 'product' : id === 'course' ? 'course' : 'session'} ({data.items.length})</button>
        {open && <Table>
          <TableHeader><TableRow><TableHead>{id === 'shop' ? 'Product' : 'Page'}</TableHead>{def.steps.map((s) => <TableHead key={s.key} className="text-right" title={s.label}>{s.key === 'whatsapp' ? 'WhatsApp' : s.key[0]!.toUpperCase() + s.key.slice(1)}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{data.items.map((it) => <TableRow key={it.item}><TableCell label="Item" className="font-semibold break-all">{it.item}</TableCell>{def.steps.map((s) => <TableCell key={s.key} label={s.label} className="text-right tabular-nums">{num(it.steps[s.key] ?? 0)}</TableCell>)}</TableRow>)}</TableBody>
        </Table>}
      </>}
    </CardContent>
  </Card>;
}

function Blog({posts}: {posts: AnalyticsSummary['blog']}) {
  const [open, setOpen] = useState<string | null>(null);
  return <Card>
    <CardHeader><CardTitle className="text-lg">Blog posts</CardTitle><CardDescription>Visits to each post and the links people clicked inside it. Choose a post to see its links.</CardDescription></CardHeader>
    <CardContent>
      {posts.length ? <Table>
        <TableHeader><TableRow><TableHead>Post</TableHead><TableHead className="text-right">Visits</TableHead><TableHead className="text-right">Views</TableHead><TableHead className="text-right">Link clicks</TableHead></TableRow></TableHeader>
        <TableBody>{posts.map((p) => {
          const clicks = p.clicks.reduce((s, c) => s + c.clicks, 0);
          return <Fragment key={p.path}>
            <TableRow className={cn(p.clicks.length && 'cursor-pointer')} onClick={() => p.clicks.length && setOpen(open === p.path ? null : p.path)}>
              <TableCell label="Post" className="font-semibold break-all">{p.clicks.length > 0 && (open === p.path ? <ChevronDown className="mr-1 inline size-4" /> : <ChevronRight className="mr-1 inline size-4" />)}<a href={`https://www.numericcvaastu.com${p.path}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{p.path.replace('/blog/', '')}</a></TableCell>
              <TableCell label="Visits" className="text-right tabular-nums">{num(p.visits)}</TableCell>
              <TableCell label="Views" className="text-right tabular-nums">{num(p.views)}</TableCell>
              <TableCell label="Link clicks" className="text-right tabular-nums">{clicks ? <b>{num(clicks)}</b> : '—'}</TableCell>
            </TableRow>
            {open === p.path && p.clicks.map((c) => <TableRow key={c.target} className="bg-secondary/50">
              <TableCell label="Link" className="pl-8 text-sm break-all"><MousePointerClick className="mr-1.5 inline size-3.5 text-primary" aria-hidden="true" />{c.target}</TableCell>
              <TableCell label="Visits" className="text-right text-sm tabular-nums">{num(c.visits)}</TableCell>
              <TableCell label="" />
              <TableCell label="Clicks" className="text-right text-sm tabular-nums">{num(c.clicks)}</TableCell>
            </TableRow>)}
          </Fragment>;
        })}</TableBody>
      </Table> : <p className="m-0 text-muted-foreground">No blog visits in this period yet.</p>}
    </CardContent>
  </Card>;
}

function Pages({pages, showSite}: {pages: AnalyticsSummary['pages']; showSite: boolean}) {
  const [q, setQ] = useState('');
  const rows = useMemo(() => (q.trim() ? pages.filter((p) => p.path.toLowerCase().includes(q.trim().toLowerCase())) : pages), [pages, q]);
  return <Card>
    <CardHeader className="flex flex-wrap items-center justify-between gap-3">
      <div><CardTitle className="text-lg">All pages</CardTitle><CardDescription>Most visited first.</CardDescription></div>
      <label className="relative w-full max-w-[280px]"><span className="sr-only">Find a page</span><Search className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" aria-hidden="true" /><Input className="pl-9" placeholder="Find a page, e.g. /blog" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    </CardHeader>
    <CardContent>
      {rows.length ? <Table>
        <TableHeader><TableRow><TableHead>Page</TableHead><TableHead className="text-right">Visits</TableHead><TableHead className="text-right">Views</TableHead></TableRow></TableHeader>
        <TableBody>{rows.map((p) => <TableRow key={`${p.site}${p.path}`}>
          <TableCell label="Page" className="break-all">{showSite && <Badge variant="muted" className="mr-2">{p.site === 'shop' ? 'Shop' : 'Website'}</Badge>}{p.path}</TableCell>
          <TableCell label="Visits" className="text-right tabular-nums">{num(p.visits)}</TableCell>
          <TableCell label="Views" className="text-right tabular-nums">{num(p.views)}</TableCell>
        </TableRow>)}</TableBody>
      </Table> : <p className="m-0 text-muted-foreground">{q ? 'No page matches that search.' : 'No visits in this period yet.'}</p>}
    </CardContent>
  </Card>;
}
