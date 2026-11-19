'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {JOURNAL_CATEGORIES} from '@sc/contracts';
import {useResource, Loading, Table, SpecForm} from '@/components/admin/kit';
import {post} from '@/lib/client';
import {date} from '@/lib/format';
import {WEBSITE_URL} from '@/components/admin/journal/store';

type Row = {id: string; slug: string; title: string; category: string; status: string; cover: {url: string; alt: string} | null; publishedAt: string | null; updatedAt: string};

/** Journal (blog) posts for numericcvaastu.com/blog. Writing happens in the editor (/admin/journal/[id]). */
export default function Journal() {
  const router = useRouter();
  const {data, error, loading} = useResource<Row[]>('/admin/journal');
  return (
    <div className="stack">
      <div><h1>Journal (website blog)</h1><p className="muted small">Articles for <a href={`${WEBSITE_URL}/blog`} target="_blank" rel="noopener noreferrer">numericcvaastu.com/blog</a>. Start a draft, write it with headings, bold text, lists, images and videos, check the SEO panel, then publish. Published posts appear on the website within a minute.</p></div>
      <div className="card"><h2>New article</h2>
        <SpecForm initial={{category: 'Numerology'}} submitLabel="Start writing" specs={[
          {key: 'title', label: 'Working title', hint: 'Article ka title. Baad mein badal sakte ho.', type: 'text'},
          {key: 'category', label: 'Category', hint: 'Blog par kis section mein dikhega.', type: 'select', options: JOURNAL_CATEGORIES.map((c) => [c, c])},
        ]} onSubmit={async (v) => { const r = await post<{id: string}>('/admin/journal', v); if (r.ok) router.push(`/admin/journal/${r.data.id}`); return r; }}/>
      </div>
      <Loading error={error} loading={loading}/>
      <Table rows={data} empty="No articles yet. Start one above." cols={[
        ['', (p) => p.cover ? <img src={p.cover.url} alt="" width={64} height={40} className="jn-thumb"/> : null],
        ['Article', (p) => <Link href={`/admin/journal/${p.id}`}><b>{p.title}</b></Link>],
        ['Category', (p) => p.category],
        ['Status', (p) => <span className={`chip ${p.status === 'PUBLISHED' ? 'ok' : ''}`}>{p.status === 'PUBLISHED' ? 'Live' : 'Draft'}</span>],
        ['Published', (p) => date(p.publishedAt)],
        ['Last edited', (p) => date(p.updatedAt)],
      ]}/>
    </div>
  );
}
