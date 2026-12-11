import 'server-only';
import {posts as codePosts} from '../data/content';

/**
 * The journal (/blog) has two sources:
 *  - posts written in code (src/data/content.js and src/data/posts/*.js), which ship with the site, and
 *  - posts written and published in the back office (commerce API → /api/v1/site/journal).
 * Pages, the sitemap, llms.txt and the site guide read both through getAllPosts()/getPost(). A back-office post with the
 * same slug as a code post replaces it. If the API is unreachable the code posts still show; nothing breaks.
 *
 * Back-office posts arrive in the shape defined in commerce/packages/contracts/src/journal.ts and are mapped here onto
 * the article format components/BlogBody.jsx renders. They refresh within a minute, or at once when the back office
 * calls /api/revalidate on publish.
 */
const apiUrl = () => (process.env.COMMERCE_API_URL || 'https://api.numericcvaastu.com').replace(/\/+$/, '');
const TAG = 'journal';

async function fetchJson(path) {
  try {
    const res = await fetch(`${apiUrl()}/api/v1${path}`, {next: {revalidate: 60, tags: [TAG]}, signal: AbortSignal.timeout(5000)});
    if (!res.ok) return null;
    return (await res.json())?.data ?? null;
  } catch {
    return null;
  }
}

const slugify = (text) => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const plain = (text) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(?<![\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu, '$1');

/** Contract blocks → BlogBody blocks. Headings get stable, unique ids for the contents box and anchor links. */
function toArticleBlocks(blocks) {
  const used = new Set();
  const idFor = (text) => { const base = slugify(plain(text)) || 'section'; let id = base; for (let n = 2; used.has(id); n++) id = `${base}-${n}`; used.add(id); return id; };
  return blocks.map((b) => {
    switch (b.type) {
      case 'heading': return [`h${b.level}`, b.text, b.level === 4 ? undefined : idFor(b.text)];
      case 'paragraph': return ['p', b.text];
      case 'list': return [b.ordered ? 'ol' : 'ul', b.items];
      case 'quote': return ['quote', b.text];
      case 'image': return ['image', {src: b.url, alt: b.alt, caption: b.caption}];
      case 'video': return ['video', {id: b.youtubeId}];
      case 'table': return ['table', {caption: b.caption, head: b.head, rows: b.rows}];
      default: return null;
    }
  }).filter(Boolean);
}

/** API post → the website's post shape (the same fields the code posts use). */
function fromApi(p, full) {
  const title = p.cover?.title || p.title;
  return {
    slug: p.slug, title: p.title, seoTitle: p.seoTitle || undefined, description: p.summary, category: p.category,
    date: String(p.publishedAt).slice(0, 10), updated: String(p.updatedAt).slice(0, 10),
    cover: {title, subtitle: p.cover?.subtitle || '', image: p.cover?.url, alt: p.cover?.alt || ''},
    keywords: p.tags.length ? p.tags : undefined, tags: p.tags, byline: p.author,
    ...(full && {blocks: toArticleBlocks(p.blocks), faqs: p.faqs.map((f) => [f.question, f.answer])}),
  };
}

const byDate = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

/** Every post for lists, newest first: back-office posts plus code posts (cards only; no article bodies). */
export async function getAllPosts() {
  const cms = ((await fetchJson('/site/journal')) ?? []).map((p) => fromApi(p, false));
  const taken = new Set(cms.map((p) => p.slug));
  return [...cms, ...codePosts.filter((p) => !taken.has(p.slug))].sort(byDate);
}

/**
 * One post with its body, or null. When the slug is the old address of a renamed back-office post, returns
 * {movedTo: newSlug} so the page can redirect permanently.
 */
export async function getPost(slug) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const cms = await fetchJson(`/site/journal/${slug}`);
  if (cms?.movedTo) return {movedTo: cms.movedTo};
  return cms ? fromApi(cms, true) : codePosts.find((p) => p.slug === slug) ?? null;
}

export const JOURNAL_CACHE_TAG = TAG;
