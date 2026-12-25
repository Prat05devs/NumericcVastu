import Link from 'next/link';
import {apiGet} from '@/lib/server-api';
import {date} from '@/lib/format';
import {Scene, type SceneName} from '@/components/store/photos';
import {EmptyPhoto} from '@/components/store/ui';

export const metadata = {title: 'Guides', description: 'Guides to choosing and caring for rudraksha, gemstones, crystals and yantras.'};
const COVERS: SceneName[] = ['rudraksha-mala', 'linen-pouch', 'bracelets'];
export default async function Guides() {
  const list = (await apiGet<{slug: string; title: string; summary: string; author: string; publishedAt: string; isDemo: boolean}[]>('/articles', {revalidate: 300, tags: ['cms']}))?.data ?? [];
  return (
    <div className="w" style={{paddingTop: 26}}>
      <div className="lhead"><h1 className="disp">Before you buy</h1><p>Plain guides to choosing, wearing and caring for rudraksha, gemstones, crystals and yantras.</p></div>
      {list.length ? <div className="journal">{list.map((a, i) => <Link key={a.slug} className="post" href={`/guides/${a.slug}`}><div className="pic"><Scene name={COVERS[i % COVERS.length]!} sizes="(max-width: 700px) 100vw, 33vw" /></div><b>{a.title}</b><span>{a.summary}</span><span>{a.author} · {date(a.publishedAt)}</span></Link>)}</div>
        : <div className="card empty"><EmptyPhoto /><h2 className="disp">Guides are on their way</h2><p className="muted">Adarshh’s first guides are being written.</p></div>}
    </div>
  );
}
