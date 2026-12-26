import {DELIVERY_TIME, GUIDES, NOT_STATED} from '@sc/contracts';
import Link from 'next/link';
import {loadCategories, sharedFilters, type Filter} from '@/lib/catalogue';
import {apiGet} from '@/lib/server-api';
import {FilterPanel} from './FilterPanel';
import {formPhoto} from './forms';
import {SceneFrame, type SceneName} from './photos';
import {ProductCard, Unavailable, EmptyPhoto, SHOP, waLink, WhatsAppIcon, type Card} from './ui';
import {SortSelect} from './SortSelect';

export type Search = Record<string, string | string[] | undefined>;

const SORTS = [['featured', 'Sort: Featured'], ['newest', 'Sort: Newest'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']] as const;
/** The filters shoppers use most come first; the first of them with a choice to make also shows as chips above the grid. */
const CHIPS = ['product_form', 'mukhi_count', 'mala_material', 'home_item', 'material', 'treatment', 'purpose'];
const ORDER = ['purpose', 'crystal_mineral', ...CHIPS, 'bead_type', 'rashi', 'mulank'];
/** A list longer than this (the 148 crystals) starts closed, so the other filters are not a long scroll away. */
const LONG = 24;
const rank = (f: Filter) => { const i = ORDER.indexOf(f.code); return i < 0 ? ORDER.length : i; };
/** Whole numbers read better with their name: “5 Mukhi”. */
const optionLabel = (f: Filter, label: string) => (f.type === 'INT' ? `${label} ${f.label}` : label);
export type Chip = {label: string; href: string; on: boolean; photo?: string};
const all = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? v.split(',') : []).filter(Boolean);
const one = (v: string | string[] | undefined) => all(v)[0];
const rupeeToPaise = (v: string | undefined) => (v && /^\d{1,9}$/.test(v.trim()) ? `${Number(v.trim()) * 100}` : undefined);

/**
 * Server-rendered listing: every filter is a plain GET form, so pages are crawlable and work without JavaScript.
 * `fixed` holds the choice the page itself makes (a purpose, Rashi or Mulank); `chips` replaces the quick filter.
 */
export async function Listing({category, collection, search, basePath, title, intro, eyebrow, scene, fixed, chips}: {category?: string; collection?: string; search: Search; basePath: string; title: string; intro?: React.ReactNode; eyebrow?: string; scene?: SceneName; fixed?: {code: string; value: string}; chips?: Chip[]}) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  for (const key of ['q', 'sort', 'cursor']) { const v = one(search[key]); if (v) params.set(key, v); }
  if (one(search['inStock']) === 'true') params.set('inStock', 'true');
  const min = rupeeToPaise(one(search['min'])); const max = rupeeToPaise(one(search['max']));
  if (min) params.set('minPrice', min);
  if (max) params.set('maxPrice', max);
  for (const [k, v] of Object.entries(search)) if (k.startsWith('attr_') && all(v).length) params.set(k, all(v).join(','));
  if (fixed) params.set(`attr_${fixed.code}`, fixed.value);
  params.set('limit', '24');
  const path = collection ? `/collections/${collection}?${params}` : `/products?${params}`;
  const [res, cats] = await Promise.all([apiGet<Card[] | {products: Card[]}>(path, {revalidate: 30}), loadCategories()]);
  const cat = cats?.find((c) => c.slug === category);
  const filters = (cat ? cat.filters : sharedFilters(cats ?? [], GUIDES.map((g) => g.code))).filter((f) => f.code !== fixed?.code && f.options.length > 1).sort((a, b) => rank(a) - rank(b));
  const active = [...filters.flatMap((f) => all(search[`attr_${f.code}`]).map((v) => optionLabel(f, f.options.find((o) => o.value === v)?.label ?? v))), ...(min || max ? [`₹${one(search['min']) ?? 0} – ${one(search['max']) ? `₹${one(search['max'])}` : 'any'}`] : []), ...(params.get('inStock') ? ['In stock'] : [])];

  // Links that keep the other choices but change one filter value.
  const linkWith = (key: string, value: string | null) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(search)) if (k !== key && k !== 'cursor' && v !== undefined) all(v).forEach((x) => q.append(k, x));
    if (value) q.set(key, value);
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const chipFilter = chips ? undefined : CHIPS.flatMap((code) => filters.find((f) => f.code === code) ?? []).at(0);
  const chosen = chipFilter ? all(search[`attr_${chipFilter.code}`]) : [];
  const quick: Chip[] = chips ?? (chipFilter ? [{label: 'All', href: linkWith(`attr_${chipFilter.code}`, null), on: !chosen.length}, ...chipFilter.options.filter((o) => o.label !== NOT_STATED).map((o) => ({label: optionLabel(chipFilter, o.label), href: linkWith(`attr_${chipFilter.code}`, o.value), on: chosen.length === 1 && chosen[0] === o.value, ...(chipFilter.code === 'product_form' && {photo: formPhoto(o.label)})}))] : []);
  const filterForm = (id: string) => (
    <form id={id} className="fl-form" method="get" action={basePath} aria-label="Filters" style={{display: 'grid', gap: 14}}>
      {one(search['q']) && <input type="hidden" name="q" value={one(search['q'])} />}
      <div className="fg"><h4>Price (₹)</h4><div className="g2"><label><span className="sr">Minimum price in rupees</span><input className="in" name="min" inputMode="numeric" placeholder="Min" defaultValue={one(search['min'])} /></label><label><span className="sr">Maximum price in rupees</span><input className="in" name="max" inputMode="numeric" placeholder="Max" defaultValue={one(search['max'])} /></label></div></div>
      {filters.map((f, i) => (
        <details className="fg" key={f.code} open={(i < 2 && f.options.length <= LONG) || all(search[`attr_${f.code}`]).length > 0}><summary>{f.label}</summary>
          <div className="opts">{f.options.map((o) => <label key={o.value} className="tick"><input type="checkbox" name={`attr_${f.code}`} value={o.value} defaultChecked={all(search[`attr_${f.code}`]).includes(o.value)} />{optionLabel(f, o.label)}</label>)}</div>
        </details>
      ))}
      <div className="fg"><h4>Availability</h4><label className="tick"><input type="checkbox" name="inStock" value="true" defaultChecked={one(search['inStock']) === 'true'} />In stock only</label></div>
      <input type="hidden" name="sort" value={one(search['sort']) ?? 'featured'} />
      <div className="row"><button className="btn sm" type="submit">Show results</button><Link prefetch={false} href={basePath} className="lnk">Clear all</Link></div>
    </form>
  );

  if (!res) return <div className="w" style={{paddingTop: 30}}><Unavailable /></div>;
  const items = Array.isArray(res.data) ? res.data : res.data.products;
  const next = res.meta.nextCursor;
  const nextParams = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) if (k !== 'cursor' && v !== undefined) all(v).forEach((x) => nextParams.append(k, x));
  if (next) nextParams.set('cursor', next);
  return (
    <div className="w">
      <div className="crumbs"><Link prefetch={false} href="/">Home</Link> / <b>{title}</b></div>
      <div className={scene ? 'lhead has-scene' : 'lhead'}>
        <div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1 className="disp">{title}</h1>{(intro || cat?.intro) && <p>{intro ?? cat?.intro}</p>}</div>
        {scene && <SceneFrame name={scene} sizes="(max-width: 1020px) 100vw, 50vw" eager />}
      </div>
      {quick.length > 0 && <nav className={quick.some((c) => c.photo) ? 'chips photos' : 'chips'} aria-label={chipFilter?.label ?? 'More to explore'}>{quick.map((c) => <Link prefetch={false} key={c.href} className={`pill${c.on ? ' on' : ''}`} aria-current={c.on ? 'page' : undefined} href={c.href}>{c.photo && <img src={c.photo} alt="" width={40} height={40} loading="lazy" decoding="async" />}{c.label}</Link>)}</nav>}
      <div className="lay">
        <FilterPanel>{filterForm('filters')}</FilterPanel>
        <section aria-live="polite">
          <div className="toolbar">
            <span><b style={{color: 'var(--espresso)'}}>{items.length}{next ? '+' : ''} result{items.length === 1 ? '' : 's'}</b>{active.length ? ` · ${active.join(' · ')}` : ''}{active.length > 0 && <> <Link prefetch={false} className="lnk" href={basePath} style={{marginLeft: 6}}>Clear</Link></>}</span>
            <span className="row">
              <details className="mf mfilter"><summary className="btn light sm">Filters{active.length ? ` · ${active.length}` : ''}</summary><div className="card" style={{position: 'absolute', zIndex: 15, left: 14, right: 14, marginTop: 8, padding: 18, maxHeight: '70vh', overflow: 'auto'}}>{filterForm('filters-m')}</div></details>
              <SortSelect value={one(search['sort']) ?? 'featured'} options={SORTS} form="filters" />
            </span>
          </div>
          {items.length ? <div className="grid4">{items.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 4} />)}</div> : (
            <div className="card empty"><EmptyPhoto /><h2 className="disp">No pieces match {active.length ? 'these filters' : 'yet'}</h2><p className="muted">{active.length ? 'Try removing a filter, or ask Adarshh’s team what would suit you.' : 'New pieces are being photographed and listed. Ask us if you are looking for something specific.'}</p><div className="row" style={{justifyContent: 'center'}}>{active.length > 0 && <Link prefetch={false} className="btn sm" href={basePath}>Clear filters</Link>}<a className="btn light sm" href={waLink(`Namaste, I am looking for ${title.toLowerCase()} on the crystal shop.`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask on WhatsApp</a></div></div>
          )}
          {(next || one(search['cursor'])) && <div className="pager">{one(search['cursor']) && <Link prefetch={false} className="btn light sm" href={basePath}>← First page</Link>}{next && <Link prefetch={false} className="btn light sm" href={`${basePath}?${nextParams}`}>Next page →</Link>}</div>}
        </section>
      </div>
      <p className="fine" style={{marginTop: 26}}>Prices include all taxes and delivery across India, in {DELIVERY_TIME}. Links with a purpose, Rashi or Mulank are traditional beliefs, not a promise of results. Questions? <a className="lnk" href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a>.</p>
    </div>
  );
}
