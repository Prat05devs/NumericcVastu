'use client';
import Link from 'next/link';
import {use, useEffect} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowLeft} from 'lucide-react';
import {useResource, Loading, Action} from '@/components/admin/kit';
import RichEditor from '@/components/admin/journal/RichEditor';
import {FaqPanel, PostSettings, PublishBar, SeoPanel} from '@/components/admin/journal/Panels';
import {useJournal, type EditorPost} from '@/components/admin/journal/store';

/** The journal editor: writing area on the left, publishing, SEO, cover and FAQ panels on the right. */
export default function JournalEditor({params}: {params: Promise<{id: string}>}) {
  const {id} = use(params);
  const router = useRouter();
  const {data, error, loading} = useResource<EditorPost>(`/admin/journal/${id}`);
  const {post, dirty, load, update, save} = useJournal();

  useEffect(() => { if (data) load(data); }, [data, load]);
  // Ctrl/⌘ + S saves; leaving with unsaved changes asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void save(); } };
    const onLeave = (e: BeforeUnloadEvent) => { if (useJournal.getState().dirty) e.preventDefault(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('beforeunload', onLeave); };
  }, [save]);

  if (!post || post.id !== id) return <div className="stack"><Loading error={error} loading={loading || !error}/></div>;
  return (
    <div className="jn">
      <div className="jn-top">
        <Link href="/admin/journal" className="small jn-back" onClick={(e) => { if (dirty && !window.confirm('Leave without saving your changes?')) e.preventDefault(); }}><ArrowLeft size={15}/> All articles</Link>
        {post.status === 'DRAFT' && <Action label="Delete draft" className="btn small ghost" method="DELETE" path={`/admin/journal/${post.id}`} confirm="Delete this draft permanently?" onDone={(r) => { if (r.ok) router.push('/admin/journal'); }}/>}
      </div>
      <div className="jn-layout">
        <div className="jn-main">
          <textarea data-slot="title" className="jn-title" rows={1} value={post.title} onChange={(e) => update({title: e.target.value.replace(/\n/g, ' ')})} placeholder="Article title" aria-label="Article title" maxLength={120}/>
          <RichEditor/>
        </div>
        <aside className="jn-side">
          <PublishBar/>
          <SeoPanel/>
          <PostSettings/>
          <FaqPanel/>
        </aside>
      </div>
    </div>
  );
}
