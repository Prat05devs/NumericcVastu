import {z} from 'zod';
import {patchOf} from './schemas.js';

/**
 * Journal (blog) posts for the main website, written in the back office and read by numericcvaastu.com/blog.
 * This module is the single definition of a post: the API validates with it, the back office editor builds it,
 * and the website renders it (src/lib/journal.js there maps it onto its article renderer).
 *
 * Inline text inside blocks uses a tiny markup, the same one the website renders:
 *   **bold**   _italic_   [label](href)        href: /internal-path, https://…, http://… or mailto:…
 * Bold italic is **_text_**. An underscore pair inside a word (file_name_here) stays plain text.
 * Anything else is plain text; the website escapes it, so stored text can never inject HTML.
 */

/** A post's web address: lowercase words joined by single hyphens, at most 60 characters, no "blog-" prefix (the
 *  address already starts with /blog/). Uniqueness is checked by the API. */
export const JOURNAL_SLUG_MAX = 60;
export const JournalSlug = z.string()
  .max(JOURNAL_SLUG_MAX, `Keep the web address to ${JOURNAL_SLUG_MAX} characters or fewer.`)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens only.')
  .refine((s) => !s.startsWith('blog-'), 'Leave out "blog-": the address already starts with /blog/.');

export const JOURNAL_CATEGORIES = ['Numerology', 'Predictions', 'Numeric Vaastu', 'Learning', 'Consultations'] as const;
export type JournalStatus = 'DRAFT' | 'PUBLISHED';

/** Links allowed in post text. Blocks javascript:, data: and protocol-relative (//host) URLs. */
export const isSafeJournalHref = (href: string) => /^(\/(?!\/)[^\s]*|https?:\/\/[^\s]+|mailto:[^\s]+)$/i.test(href);
const INLINE_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

const Inline = (max: number) => z.string().trim().min(1).max(max).refine(
  (text) => [...text.matchAll(INLINE_LINK)].every((m) => isSafeJournalHref(m[2]!)),
  'Links must start with /, https://, http:// or mailto:',
);
const Cell = z.string().trim().max(300);
/** Uploaded journal images: journal/<post id>/<upload id>.<ext>, as issued by the presign endpoint. */
export const JournalMediaKey = z.string().regex(/^journal\/[0-9A-HJKMNP-TV-Z]{26}\/[0-9A-HJKMNP-TV-Z]{26}\.(jpg|png|webp|avif)$/, 'Upload the image again.');
const YouTubeId = z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'Paste a YouTube link or the 11-character video id.');
const Alt = z.string().trim().min(5, 'Describe the image in a few words (alt text).').max(160);

export const JournalBlock = z.discriminatedUnion('type', [
  z.object({type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3), z.literal(4)]), text: Inline(200)}),
  z.object({type: z.literal('paragraph'), text: Inline(5000)}),
  z.object({type: z.literal('list'), ordered: z.boolean(), items: z.array(Inline(1500)).min(1).max(60)}),
  z.object({type: z.literal('quote'), text: Inline(2000)}),
  z.object({type: z.literal('image'), objectKey: JournalMediaKey, alt: Alt, caption: z.string().trim().max(200)}),
  z.object({type: z.literal('table'), caption: z.string().trim().max(120), head: z.array(Cell).min(1).max(8), rows: z.array(z.array(Cell).min(1).max(8)).min(1).max(80)}),
  z.object({type: z.literal('video'), youtubeId: YouTubeId}),
]);
export type JournalBlock = z.infer<typeof JournalBlock>;

const JournalFaq = z.object({question: z.string().trim().min(5).max(200), answer: z.string().trim().min(10).max(1200)});
const JournalCover = z.object({objectKey: JournalMediaKey, alt: Alt, title: z.string().trim().max(60), subtitle: z.string().trim().max(80)});

export const JournalPostIn = z.object({
  slug: JournalSlug,
  title: z.string().trim().min(5).max(120),
  /** Meta description and the line under the title on cards. */
  summary: z.string().trim().max(170).default(''),
  /** Title shown in Google; falls back to the title. */
  seoTitle: z.string().trim().max(70).default(''),
  /** The one search phrase this post should rank for. Drives the SEO checklist; not shown to readers. */
  focusKeyword: z.string().trim().max(80).default(''),
  /** Topics shown as chips under the article and sent as page keywords. */
  tags: z.array(z.string().trim().min(2).max(40)).max(10).default([]),
  category: z.enum(JOURNAL_CATEGORIES),
  cover: JournalCover.nullable().default(null),
  blocks: z.array(JournalBlock).max(400).default([]),
  faqs: z.array(JournalFaq).max(12).default([]),
  author: z.string().trim().min(2).max(120).default('Adarshh Panndey'),
});
export type JournalPostIn = z.infer<typeof JournalPostIn>;
/** Saves send the version they started from; a stale version is rejected so two editors never overwrite each other. */
export const JournalPostPatch = patchOf(JournalPostIn).extend({version: z.number().int().min(0)});

// ───────────── Text helpers

/** Italic: _text_ not touching a letter or digit on the outside. */
const INLINE_ITALIC = /(?<![\p{L}\p{N}])_([^_]+)_(?![\p{L}\p{N}])/gu;
/** Readable text of inline markup: drops ** and _, keeps link labels. */
export const plainInline = (text: string) => text.replace(INLINE_LINK, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(INLINE_ITALIC, '$1');

function journalPlainText(blocks: readonly JournalBlock[]): string {
  return blocks.map((b) => {
    switch (b.type) {
      case 'heading': case 'paragraph': case 'quote': return plainInline(b.text);
      case 'list': return b.items.map(plainInline).join('\n');
      case 'table': return [b.caption, ...b.head, ...b.rows.flat()].join(' ');
      case 'image': return b.caption;
      case 'video': return '';
    }
  }).join('\n');
}

export const wordCount = (text: string) => (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;

/** URL slug from a title: lower case, ASCII letters and digits, single dashes, no "blog-" prefix, cut at a whole word
 *  so it stays within JOURNAL_SLUG_MAX. Non-Latin words (e.g. Hindi) drop out; staff can edit the result. */
export function journalSlugify(text: string): string {
  const slug = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').replace(/^(blog-)+/, '');
  if (slug.length <= JOURNAL_SLUG_MAX) return slug;
  const cut = slug.slice(0, JOURNAL_SLUG_MAX + 1);
  return cut.slice(0, cut.lastIndexOf('-') > 0 ? cut.lastIndexOf('-') : JOURNAL_SLUG_MAX).replace(/-+$/, '');
}

/** Pulls the id out of any YouTube link (watch, youtu.be, shorts, embed) or returns a bare id. */
export function youtubeIdFrom(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1]! : null;
}

// ───────────── Publishing rules and SEO checklist

type Draft = Pick<JournalPostIn, 'slug' | 'title' | 'summary' | 'seoTitle' | 'focusKeyword' | 'cover' | 'blocks' | 'faqs'>;

/** Hard rules: a post that breaks one cannot be published (the API enforces these; the editor shows them). */
export function journalPublishProblems(post: Draft): string[] {
  const words = wordCount(journalPlainText(post.blocks));
  return [
    post.title.trim().length < 10 && 'Write a title of at least 10 characters.',
    post.summary.trim().length < 50 && 'Write a summary (meta description) of at least 50 characters.',
    !post.cover && 'Add a cover image with alt text.',
    words < 150 && `Write at least 150 words (now ${words}).`,
  ].filter((p): p is string => Boolean(p));
}

export type SeoCheck = {id: string; ok: boolean; label: string; tip: string};

/** The effective Google title: the SEO title, or the title with the brand added. */
export const journalSeoTitle = (post: Pick<Draft, 'seoTitle' | 'title'>) => post.seoTitle.trim() || `${post.title.trim()} | NumericcVaastu`;

/**
 * On-page SEO checklist, in the spirit of Yoast: Google ranks on visible content, so the focus keyword has to appear
 * where readers and crawlers look (title, address, description, opening, headings). Advice only; never blocks publishing.
 */
export function journalSeoChecks(post: Draft): SeoCheck[] {
  const kw = post.focusKeyword.trim().toLowerCase();
  const has = (text: string) => kw !== '' && text.toLowerCase().includes(kw);
  const text = journalPlainText(post.blocks);
  const words = wordCount(text);
  const firstParagraph = post.blocks.find((b) => b.type === 'paragraph');
  const headings = post.blocks.filter((b) => b.type === 'heading');
  const internalLinks = post.blocks.flatMap((b) => b.type === 'paragraph' || b.type === 'quote' ? [b.text] : b.type === 'list' ? b.items : [])
    .flatMap((t) => [...t.matchAll(INLINE_LINK)]).filter((m) => m[2]!.startsWith('/')).length;
  const kwWords = kw ? wordCount(kw) : 0;
  const occurrences = kw ? text.toLowerCase().split(kw).length - 1 : 0;
  const density = words && kwWords ? (occurrences * kwWords * 100) / words : 0;
  const title = journalSeoTitle(post);
  const summary = post.summary.trim();
  return [
    {id: 'keyword', ok: kw.length >= 3, label: 'Focus keyword chosen', tip: 'Pick the one phrase people would type into Google, e.g. “2027 numerology predictions”.'},
    {id: 'keyword-title', ok: has(title), label: 'Focus keyword in the Google title', tip: 'Put the phrase in the SEO title, ideally near the start.'},
    {id: 'keyword-slug', ok: kw !== '' && post.slug.includes(journalSlugify(kw)), label: 'Focus keyword in the web address', tip: 'Use the phrase in the slug, e.g. /blog/2027-numerology-predictions.'},
    {id: 'keyword-summary', ok: has(summary), label: 'Focus keyword in the meta description', tip: 'Google bolds matching words in the description under your link.'},
    {id: 'keyword-intro', ok: firstParagraph ? has(plainInline(firstParagraph.text)) : false, label: 'Focus keyword in the first paragraph', tip: 'Say what the article is about in the opening lines.'},
    {id: 'keyword-heading', ok: headings.some((h) => has(plainInline(h.text))), label: 'Focus keyword in a heading', tip: 'Use the phrase, or a close variant, in at least one H2 or H3.'},
    {id: 'density', ok: density >= 0.5 && density <= 3, label: `Keyword used naturally (${density.toFixed(1)}%)`, tip: 'Aim for 0.5–3% of the words. Repeating it too often reads as spam.'},
    {id: 'title-length', ok: title.length >= 30 && title.length <= 60, label: `Google title length (${title.length}/60)`, tip: 'Keep it 30–60 characters so Google shows all of it.'},
    {id: 'summary-length', ok: summary.length >= 120 && summary.length <= 160, label: `Meta description length (${summary.length}/160)`, tip: 'Write 120–160 characters that make people want to click.'},
    {id: 'length', ok: words >= 600, label: `Article length (${words} words)`, tip: 'In-depth articles of 600+ words tend to rank better than short ones.'},
    {id: 'structure', ok: headings.length >= Math.max(1, Math.floor(words / 350)), label: 'Broken up with headings', tip: 'Add an H2 or H3 roughly every 300 words so readers can scan.'},
    {id: 'internal-links', ok: internalLinks >= 2, label: `Links to other pages on the site (${internalLinks})`, tip: 'Link to at least 2 related pages, e.g. a course, the calculator or another article.'},
    {id: 'cover', ok: Boolean(post.cover?.alt), label: 'Cover image with alt text', tip: 'Alt text describes the image for Google Images and screen readers.'},
    {id: 'faq', ok: post.faqs.length >= 2, label: 'FAQ section', tip: 'Two or more questions and answers can appear directly in Google results.'},
  ];
}

export const journalSeoScore = (checks: readonly SeoCheck[]) => Math.round((checks.filter((c) => c.ok).length * 100) / checks.length);
