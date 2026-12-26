'use client';
import {create} from 'zustand';
import {JournalPostIn, type JournalBlock, type JournalStatus} from '@sc/contracts';
import {call, post as apiPost, type Result} from '@/lib/client';

/**
 * State of the post open in the journal editor, shared by its panels (writing area, cover, SEO, FAQ, publish bar).
 * One post is edited at a time, so a single store is enough; `load` resets it when another post is opened.
 * Every write goes through `save`/`publish`/`unpublish`, which keep `version` in step with the API's optimistic check.
 */
/** The main website, where published posts appear under /blog. */
export const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL ?? 'https://www.numericcvaastu.com').replace(/\/+$/, '');

type WithUrl<T> = T & {url?: string};
export type EditorPost = Omit<JournalPostIn, 'cover' | 'blocks'> & {
  id: string; status: JournalStatus; version: number; publishedAt: string | null; updatedAt: string;
  cover: WithUrl<NonNullable<JournalPostIn['cover']>> | null;
  blocks: WithUrl<JournalBlock>[];
};
export type Notice = {tone: 'ok' | 'bad'; text: string; details?: string[]};

type State = {
  post: EditorPost | null;
  dirty: boolean;
  busy: 'save' | 'publish' | 'unpublish' | null;
  notice: Notice | null;
  load: (post: EditorPost) => void;
  update: (patch: Partial<EditorPost>) => void;
  save: () => Promise<boolean>;
  publish: () => Promise<void>;
  unpublish: () => Promise<void>;
};

/** Only the fields the API accepts; display-only URLs are dropped. */
const payload = (p: EditorPost) => ({
  slug: p.slug, title: p.title, summary: p.summary, seoTitle: p.seoTitle, focusKeyword: p.focusKeyword, tags: p.tags, category: p.category, author: p.author,
  cover: p.cover && {objectKey: p.cover.objectKey, alt: p.cover.alt, title: p.cover.title, subtitle: p.cover.subtitle},
  blocks: p.blocks.map(({url: _url, ...b}) => b as JournalBlock), faqs: p.faqs, version: p.version,
});

/** Validation problems in plain words, checked in the browser before anything is sent. */
function draftIssues(p: EditorPost): string[] {
  const r = JournalPostIn.safeParse(payload(p));
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(' › ') || 'Post'}: ${i.message}`);
}

const failure = (r: Extract<Result<unknown>, {ok: false}>): Notice => ({
  tone: 'bad', text: r.error.message,
  details: Array.isArray(r.error.details) ? (r.error.details as (string | {message?: string; path?: string})[]).map((d) => typeof d === 'string' ? d : d.message ?? d.path ?? '') : undefined,
});

export const useJournal = create<State>((set, get) => ({
  post: null, dirty: false, busy: null, notice: null,
  load: (post) => set({post, dirty: false, busy: null, notice: null}),
  update: (patch) => set((s) => (s.post ? {post: {...s.post, ...patch}, dirty: true} : s)),

  async save() {
    const p = get().post;
    if (!p || get().busy) return false;
    const issues = draftIssues(p);
    if (issues.length) { set({notice: {tone: 'bad', text: 'Fix these before saving.', details: issues}}); return false; }
    set({busy: 'save', notice: null});
    const r = await call<{version: number}>('PATCH', `/admin/journal/${p.id}`, payload(p));
    if (!r.ok) { set({busy: null, notice: failure(r)}); return false; }
    set((s) => ({busy: null, dirty: false, post: s.post && {...s.post, version: r.data.version}, notice: {tone: 'ok', text: p.status === 'PUBLISHED' ? 'Saved. The website updates within a minute.' : 'Draft saved.'}}));
    return true;
  },

  async publish() {
    if (get().dirty && !(await get().save())) return;
    const p = get().post!;
    set({busy: 'publish'});
    const r = await apiPost<{version: number; url: string}>(`/admin/journal/${p.id}/publish`, {version: p.version});
    if (!r.ok) return set({busy: null, notice: failure(r)});
    set((s) => ({busy: null, post: s.post && {...s.post, version: r.data.version, status: 'PUBLISHED', publishedAt: s.post.publishedAt ?? new Date().toISOString()}, notice: {tone: 'ok', text: 'Published. It appears on the website within a minute.'}}));
  },

  async unpublish() {
    const p = get().post!;
    set({busy: 'unpublish'});
    const r = await apiPost<{version: number}>(`/admin/journal/${p.id}/unpublish`, {version: p.version});
    if (!r.ok) return set({busy: null, notice: failure(r)});
    set((s) => ({busy: null, post: s.post && {...s.post, version: r.data.version, status: 'DRAFT'}, notice: {tone: 'ok', text: 'Taken off the website. It is a draft again.'}}));
  },
}));
