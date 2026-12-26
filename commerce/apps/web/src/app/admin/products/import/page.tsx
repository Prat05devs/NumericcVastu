'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ProductImport, type PublishCheck} from '@sc/contracts';
import {Table, useResource} from '@/components/admin/kit';
import {call, post, type ApiError} from '@/lib/client';
import {compressImage, uploadFile} from '@/lib/upload';

type Item = ProductImport['products'][number];
type Outcome = {title: string; id?: string; note: string};
/** The same answer for every product in the file. `returnable` is '' until it has been decided. */
type Choices = {stock: string; returnable: '' | 'yes' | 'no'; publish: boolean};
const ALREADY_THERE = 'Already in the shop, left as it is';
/** Products added at the same time: most of the wait is the connection, and the API's database allows five at once. */
const AT_ONCE = 4;
const whyBlocked = (e: ApiError) => (Array.isArray(e.details) ? `Kept as a draft: ${(e.details as PublishCheck[]).map((c) => c.message).join('; ')}` : e.message);

/** Creates one product with its details, sizes, stock and photos. Returns what went wrong, or an empty note. */
async function importOne(item: Item, categoryId: string, photos: Map<string, File>, choices: Choices): Promise<Outcome> {
  const {category: _category, variants, photos: wanted, ...draft} = item;
  const stock = Number(choices.stock);
  const made = await post<{id: string}>('/admin/products', {...draft, categoryId, ...(choices.returnable && {returnEligible: choices.returnable === 'yes'})});
  if (!made.ok) return {title: item.title, note: made.status === 409 ? ALREADY_THERE : made.error.message};
  const id = made.data.id;
  const problems: string[] = [];
  const variantIds = new Map<string, string>();
  for (const v of variants) {
    const r = await post<{id: string}>(`/admin/products/${id}/variants`, v);
    if (!r.ok) { problems.push(`${v.sku}: ${r.error.message}`); continue; }
    variantIds.set(v.sku, r.data.id);
    if (!stock) continue;
    const counted = await call('PATCH', `/admin/inventory/${r.data.id}`, {delta: stock, reason: 'RECEIPT', expectedVersion: 0});
    if (!counted.ok) problems.push(`${v.sku}: ${counted.error.message}`);
  }
  for (const [position, p] of wanted.entries()) {
    const file = photos.get(p.file);
    if (!file) { problems.push(`Photo ${p.file} was not chosen`); continue; }
    const {blob, type} = await compressImage(file);
    const up = await uploadFile(`/admin/products/${id}/media/presign`, blob, type, {purpose: 'product'});
    if ('error' in up) { problems.push(`${p.file}: ${up.error}`); continue; }
    const r = await post(`/admin/products/${id}/media`, {objectKey: up.objectKey, altText: p.alt, authorized: true, position, variantId: (p.sku && variantIds.get(p.sku)) || null});
    if (!r.ok) problems.push(`${p.file}: ${r.error.message}`);
  }
  if (choices.publish && !problems.length) {
    const live = await post(`/admin/products/${id}/publish`);
    if (!live.ok) problems.push(whyBlocked(live.error));
  }
  return {title: item.title, id, note: problems.join('; ')};
}

export default function ImportProducts() {
  const {data: categories} = useResource<{id: string; slug: string}[]>('/admin/categories');
  const [items, setItems] = useState<Item[]>([]);
  const [photos, setPhotos] = useState<Map<string, File>>(new Map());
  const [allowed, setAllowed] = useState(false);
  const [choices, setChoices] = useState<Choices>({stock: '', returnable: '', publish: false});
  const [error, setError] = useState('');
  const [results, setResults] = useState<Outcome[]>([]);
  const [running, setRunning] = useState(false);

  async function readFile(file: File | undefined) {
    setItems([]); setResults([]); setError('');
    if (!file) return;
    const json: unknown = await file.text().then(JSON.parse).catch(() => null);
    const parsed = ProductImport.safeParse(json);
    if (parsed.success) setItems(parsed.data.products);
    else setError(json === null ? 'That is not a products file.' : `Line to fix: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(' › ')}: ${i.message}`).join('; ')}`);
  }
  async function run(e: React.FormEvent) {
    e.preventDefault(); setRunning(true); setResults([]);
    const queue = [...items];
    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        const slug = item.category, category = categories?.find((c) => c.slug === slug);
        const outcome = category ? await importOne(item, category.id, photos, choices) : {title: item.title, note: `Unknown category "${slug}"`};
        setResults((r) => [...r, outcome]);
      }
    };
    await Promise.all(Array.from({length: AT_ONCE}, worker));
    setRunning(false);
  }
  const missing = items.flatMap((i) => i.photos).filter((p) => !photos.has(p.file)).length;
  const attention = results.filter((r) => r.note);
  const readyToPublish = Number(choices.stock) > 0 && choices.returnable !== '';
  return (
    <div className="stack">
      <h1>Import products</h1>
      <form className="card stack" style={{maxWidth: 680}} onSubmit={run}>
        <p className="small muted">Adds many products at once, as drafts unless you choose to publish them. Products already in the shop are left as they are, so it is safe to run the same file again.</p>
        <label>Products file (products.json)<input type="file" accept="application/json,.json" disabled={running} onChange={(e) => void readFile(e.target.files?.[0])} /></label>
        <label>Photos (select them all)<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={running} onChange={(e) => setPhotos(new Map([...(e.target.files ?? [])].map((f) => [f.name, f])))} /></label>
        {error && <p className="err">{error}</p>}
        {items.length > 0 && <p role="status">Products: {items.length}. Sizes: {items.reduce((n, i) => n + i.variants.length, 0)}. {missing ? `Photos still to choose: ${missing}.` : 'All photos chosen.'}</p>}
        <label>Pieces to sell, for each size<input type="number" min={0} max={10000} step={1} inputMode="numeric" value={choices.stock} disabled={running} onChange={(e) => setChoices({...choices, stock: e.target.value, publish: false})} /><span className="small muted">How many of each size the supplier can send. The shop stops selling a size when they run out.</span></label>
        <label>Can buyers return these?<select value={choices.returnable} disabled={running} onChange={(e) => setChoices({...choices, returnable: e.target.value as Choices['returnable'], publish: false})}><option value="">Decide later</option><option value="yes">Yes, under the returns policy</option><option value="no">No</option></select></label>
        <label className="check"><input type="checkbox" checked={choices.publish} disabled={running || !readyToPublish} onChange={(e) => setChoices({...choices, publish: e.target.checked})} /> Publish every product that is complete{readyToPublish ? '' : ' (fill in the two answers above first)'}. The rest stay drafts.</label>
        <label className="check"><input type="checkbox" checked={allowed} onChange={(e) => setAllowed(e.target.checked)} /> These photos are ours, or the supplier has allowed us to use them. No competitor or stock images.</label>
        <div><button className="btn" disabled={running || !items.length || missing > 0 || !allowed || !categories}>{running ? `Importing: ${results.length} of ${items.length} done…` : choices.publish ? 'Add and publish' : 'Create drafts'}</button></div>
        {running && <p className="small muted">Keep this page open until it finishes.</p>}
      </form>
      {results.length > 0 && !running && <p role="status">{choices.publish ? 'Published' : 'Drafts created'}: {results.length - attention.length}. {attention.length ? `To look at: ${attention.length}.` : ''} <Link href="/admin/products">See all products</Link></p>}
      {attention.length > 0 && <Table rows={attention} cols={[['Product', (r) => (r.id ? <Link href={`/admin/products/${r.id}`}>{r.title}</Link> : r.title)], ['What happened', (r) => r.note]]} />}
    </div>
  );
}
