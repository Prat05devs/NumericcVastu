'use client';
import {useMemo, useState} from 'react';
import {Check, CircleAlert, ExternalLink, ImagePlus, Plus, X} from 'lucide-react';
import {JOURNAL_CATEGORIES, journalPublishProblems, journalSeoChecks, journalSeoScore, journalSeoTitle, journalSlugify} from '@sc/contracts';
import {compressImage, uploadFile} from '@/lib/upload';
import {date} from '@/lib/format';
import {useJournal, WEBSITE_URL, type EditorPost} from './store';

/** The side panels of the journal editor. Each reads and writes the shared post in the store. */
const usePost = () => useJournal((s) => s.post!);
const useUpdate = () => useJournal((s) => s.update);
const count = (n: number, min: number, max: number) => <span className={`jn-count${n >= min && n <= max ? ' is-ok' : ''}`}>{n}/{max}</span>;

// ───────────── Publish

export function PublishBar() {
  const {post, dirty, busy, notice, save, publish, unpublish} = useJournal();
  const p = post!;
  const problems = journalPublishProblems(p);
  const live = p.status === 'PUBLISHED';
  return <section className="card jn-panel" aria-label="Publish">
    <div className="jn-status">
      <span className={`chip ${live ? 'ok' : ''}`}>{live ? 'Live on the website' : 'Draft'}</span>
      {dirty ? <span className="small muted">Unsaved changes</span> : <span className="small muted">Saved {date(p.updatedAt)}</span>}
    </div>
    <div className="row jn-actions">
      <button type="button" className="btn ghost" onClick={() => void save()} disabled={!!busy || !dirty}>{busy === 'save' ? 'Saving…' : live ? 'Update' : 'Save draft'}</button>
      {live
        ? <button type="button" className="btn ghost" onClick={() => void unpublish()} disabled={!!busy}>{busy === 'unpublish' ? '…' : 'Unpublish'}</button>
        : <button type="button" className="btn" onClick={() => void publish()} disabled={!!busy || problems.length > 0}>{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>}
    </div>
    {live && <a className="small jn-live" href={`${WEBSITE_URL}/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">Open on the website <ExternalLink size={13}/></a>}
    {!live && problems.length > 0 && <ul className="jn-problems">{problems.map((x) => <li key={x}><CircleAlert size={14}/>{x}</li>)}</ul>}
    {notice && <div className={`alert ${notice.tone} small`} role="status">{notice.text}{notice.details && <ul>{notice.details.map((d) => <li key={d}>{d}</li>)}</ul>}</div>}
    <p className="small muted">Tip: press Ctrl/⌘ + S to save.</p>
  </section>;
}

// ───────────── SEO

export function SeoPanel() {
  const p = usePost();
  const update = useUpdate();
  const checks = useMemo(() => journalSeoChecks(p), [p]);
  const score = journalSeoScore(checks);
  const title = journalSeoTitle(p);
  const tone = score >= 80 ? 'good' : score >= 50 ? 'fair' : 'poor';
  return <section className="card jn-panel" aria-labelledby="jn-seo">
    <div className="jn-panelhead"><h2 id="jn-seo">Google & SEO</h2><span className={`jn-score is-${tone}`} aria-label={`SEO score ${score} out of 100`}>{score}</span></div>
    <label className="field">Focus keyword
      <input value={p.focusKeyword} onChange={(e) => update({focusKeyword: e.target.value})} placeholder="e.g. 2027 numerology predictions"/>
      <small className="muted">Woh ek phrase jo log Google par search karenge. Use it in the title, the first paragraph and one heading.</small>
    </label>
    <label className="field">Google title {count(title.length, 30, 60)}
      <input value={p.seoTitle} onChange={(e) => update({seoTitle: e.target.value})} placeholder={`${p.title} | NumericcVaastu`}/>
    </label>
    <label className="field">Web address
      <span className="jn-slug"><span className="muted">/blog/</span><input value={p.slug} onChange={(e) => update({slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-{2,}/g, '-')})} onBlur={(e) => update({slug: journalSlugify(e.target.value) || journalSlugify(p.title)})}/></span>
      {p.status === 'PUBLISHED' && <small className="muted">The old address of a live post keeps working: it redirects to the new one.</small>}
    </label>
    <label className="field">Meta description {count(p.summary.length, 120, 160)}
      <textarea rows={3} value={p.summary} onChange={(e) => update({summary: e.target.value})} placeholder="One or two sentences that make people want to click. Also shown on the blog card."/>
    </label>
    <div className="jn-serp" aria-label="Google preview">
      <small>numericcvaastu.com › blog › {p.slug}</small>
      <b>{title.length > 60 ? `${title.slice(0, 59)}…` : title}</b>
      <p>{p.summary || 'Your meta description appears here.'}</p>
    </div>
    <ul className="jn-checks">{checks.map((c) => <li key={c.id} className={c.ok ? 'is-ok' : ''}>
      {c.ok ? <Check size={15}/> : <CircleAlert size={15}/>}<span><b>{c.label}</b>{!c.ok && <small>{c.tip}</small>}</span>
    </li>)}</ul>
  </section>;
}

// ───────────── Cover, category, tags, author

export function PostSettings() {
  const p = usePost();
  const update = useUpdate();
  const [msg, setMsg] = useState('');
  const [tag, setTag] = useState('');
  async function upload(f: File | undefined) {
    if (!f) return;
    setMsg('Uploading…');
    const {blob, type} = await compressImage(f);
    const up = await uploadFile(`/admin/journal/${p.id}/media/presign`, blob, type);
    if ('error' in up) return setMsg(up.error);
    setMsg('');
    update({cover: {objectKey: up.objectKey, url: up.publicUrl, alt: p.cover?.alt ?? '', title: p.cover?.title ?? '', subtitle: p.cover?.subtitle ?? ''}});
  }
  const cover = (patch: Partial<NonNullable<EditorPost['cover']>>) => p.cover && update({cover: {...p.cover, ...patch}});
  const addTag = () => { const t = tag.trim(); if (t.length >= 2 && !p.tags.includes(t) && p.tags.length < 10) update({tags: [...p.tags, t]}); setTag(''); };
  return <section className="card jn-panel" aria-labelledby="jn-cover">
    <h2 id="jn-cover">Cover & card</h2>
    <CoverPreview post={p}/>
    <label className="btn small ghost jn-upload"><ImagePlus size={15}/> {p.cover ? 'Replace photo' : 'Upload cover photo'}
      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }}/>
    </label>
    {msg && <p className="small muted" role="status">{msg}</p>}
    <small className="muted">A portrait of Adarshh works best: it sits on the right of the purple card, like the other blog covers.</small>
    {p.cover && <>
      <label className="field">Alt text<input value={p.cover.alt} onChange={(e) => cover({alt: e.target.value})} placeholder="e.g. Adarshh Panndey at a podcast microphone"/></label>
      <label className="field">Card title (short) {count(p.cover.title.length, 1, 60)}<input value={p.cover.title} onChange={(e) => cover({title: e.target.value})} placeholder={p.title.slice(0, 40)}/></label>
      <label className="field">Card subtitle {count(p.cover.subtitle.length, 1, 80)}<input value={p.cover.subtitle} onChange={(e) => cover({subtitle: e.target.value})} placeholder="e.g. Predictions for Mulank 1 to 9"/></label>
    </>}
    <label className="field">Category
      <select value={p.category} onChange={(e) => update({category: e.target.value as EditorPost['category']})}>{JOURNAL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
    </label>
    <div className="field">Topics (tags)
      <div className="jn-tags">{p.tags.map((t) => <span key={t} className="chip">{t}<button type="button" onClick={() => update({tags: p.tags.filter((x) => x !== t)})} aria-label={`Remove ${t}`}><X size={12}/></button></span>)}</div>
      <span className="row"><input value={tag} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} placeholder="e.g. Mulank, Lo Shu grid" aria-label="New topic"/><button type="button" className="btn small ghost" onClick={addTag}>Add</button></span>
      <small className="muted">Shown as topic chips on the article. Use words readers would search; hashtags (#) don’t help Google.</small>
    </div>
    <label className="field">Author<input value={p.author} onChange={(e) => update({author: e.target.value})}/></label>
  </section>;
}

/** The blog card as it appears on the website: purple panel, logo, title, subtitle, photo fading in on the right. */
function CoverPreview({post}: {post: EditorPost}) {
  return <div className="jn-cardpreview" aria-hidden="true">
    {post.cover?.url && <img className="jn-cardpreview__photo" src={post.cover.url} alt=""/>}
    <img className="jn-cardpreview__logo" src="/brand/logo-nv.webp" alt=""/>
    <div className="jn-cardpreview__text"><strong>{post.cover?.title || post.title}</strong><i/>{post.cover?.subtitle && <small>{post.cover.subtitle}</small>}</div>
  </div>;
}

// ───────────── FAQ

export function FaqPanel() {
  const p = usePost();
  const update = useUpdate();
  const set = (i: number, patch: Partial<EditorPost['faqs'][number]>) => update({faqs: p.faqs.map((f, j) => (j === i ? {...f, ...patch} : f))});
  return <section className="card jn-panel" aria-labelledby="jn-faq">
    <h2 id="jn-faq">FAQ (optional)</h2>
    <p className="small muted">Questions readers ask, answered in a sentence or two. Google can show them directly in search results.</p>
    {p.faqs.map((f, i) => <div key={i} className="jn-faq">
      <label className="field">Question<input value={f.question} onChange={(e) => set(i, {question: e.target.value})}/></label>
      <label className="field">Answer<textarea rows={3} value={f.answer} onChange={(e) => set(i, {answer: e.target.value})}/></label>
      <button type="button" className="btn small ghost" onClick={() => update({faqs: p.faqs.filter((_, j) => j !== i)})}><X size={14}/> Remove</button>
    </div>)}
    {p.faqs.length < 12 && <button type="button" className="btn small ghost" onClick={() => update({faqs: [...p.faqs, {question: '', answer: ''}]})}><Plus size={14}/> Add a question</button>}
  </section>;
}
