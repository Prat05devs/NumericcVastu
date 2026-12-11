import {Router} from 'express';
import {z} from 'zod';
import * as C from '@sc/contracts';
import type {JournalBlock, JournalPostIn} from '@sc/contracts';
import {prisma} from '../lib/db.js';
import {AppError, notFound} from '../lib/errors.js';
import {ulid} from '../lib/ids.js';
import {mediaUrl} from '../lib/media.js';
import {noStore, param, parse, publicCache, route, send} from '../lib/http.js';
import {audit} from '../lib/audit.js';
import {enqueue} from '../lib/outbox.js';
import {isUniqueViolation, transaction} from '../lib/tx.js';
import {objectKeyFor, presignUpload} from '../lib/storage.js';
import {auditCtx, requireStaff} from '../middleware/auth.js';
import {rateLimit} from '../middleware/core.js';
import {Prisma, type JournalPost} from '../generated/prisma/client.js';

/**
 * Journal (blog) for the main website. Staff write posts in the back office (/admin/journal); numericcvaastu.com
 * reads published posts from /site/journal and renders them on /blog. The post shape lives in @sc/contracts (journal.ts).
 * Publishing, unpublishing and edits to live posts ask the website to refresh its journal pages (job: site.revalidate).
 */
export const journalRouter = Router();
const r = journalRouter;
const staff = requireStaff('cms.write');
const browseLimit = rateLimit('journal', 300, 60_000);
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'] as const;

// ───────────── Mapping

/** Database row → the contract shape (plus id, status and version for the editor). */
function toPost(p: JournalPost) {
  return {
    id: p.id, slug: p.slug, title: p.title, summary: p.summary, seoTitle: p.seoTitle, focusKeyword: p.focusKeyword,
    tags: p.tagsJson as string[], category: p.category as JournalPostIn['category'], cover: p.coverJson as JournalPostIn['cover'],
    blocks: p.blocksJson as JournalBlock[], faqs: p.faqsJson as JournalPostIn['faqs'], author: p.author,
    status: p.status as C.JournalStatus, version: p.version, publishedAt: p.publishedAt, updatedAt: p.updatedAt,
  };
}
/** Contract shape → database columns (the inverse of toPost). */
const toRow = (p: JournalPostIn) => ({
  slug: p.slug, title: p.title, summary: p.summary, seoTitle: p.seoTitle, focusKeyword: p.focusKeyword, category: p.category, author: p.author,
  tagsJson: p.tags, coverJson: p.cover ?? Prisma.DbNull, blocksJson: p.blocks, faqsJson: p.faqs,
});
/** Adds public URLs for the cover and image blocks; the database keeps storage keys only. */
function withMedia<T extends {cover: JournalPostIn['cover']; blocks: JournalBlock[]}>(post: T) {
  return {
    ...post,
    cover: post.cover && {...post.cover, url: mediaUrl(post.cover.objectKey)},
    blocks: post.blocks.map((b) => b.type === 'image' ? {...b, url: mediaUrl(b.objectKey)} : b),
  };
}
const ownMedia = (id: string, post: Pick<JournalPostIn, 'cover' | 'blocks'>) =>
  [post.cover?.objectKey, ...post.blocks.map((b) => b.type === 'image' ? b.objectKey : undefined)].every((key) => !key || key.startsWith(`journal/${id}/`));

/** Asks numericcvaastu.com to refresh its journal pages (one cache tag covers the list, the posts and the home page). */
const refreshSite = (tx: Parameters<typeof enqueue>[0]) => enqueue(tx, 'site.revalidate', {tags: ['journal']}, null);

async function load(id: string) {
  const p = await prisma.journalPost.findUnique({where: {id}});
  if (!p) throw notFound('Post');
  return p;
}
const stale = () => new AppError('STALE_VERSION', 409, 'Someone else saved this post. Reload to see their changes.');

// ───────────── Back office

route(r, {method: 'get', path: '/admin/journal', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'All journal posts, newest first'}, staff, async (_req, res) => {
  noStore(res);
  const rows = await prisma.journalPost.findMany({orderBy: {updatedAt: 'desc'}, take: 500});
  send(res, rows.map((p) => {
    const post = withMedia(toPost(p));
    return {id: post.id, slug: post.slug, title: post.title, category: post.category, status: post.status, cover: post.cover, publishedAt: post.publishedAt, updatedAt: post.updatedAt};
  }));
});

const Create = z.object({title: z.string().trim().min(5).max(120), category: z.enum(C.JOURNAL_CATEGORIES)});
route(r, {method: 'post', path: '/admin/journal', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Start a draft (slug made from the title)', body: Create}, staff, async (req, res) => {
  const b = parse(Create, req.body);
  const id = ulid();
  const base = C.journalSlugify(b.title) || 'post';
  const post = C.JournalPostIn.parse({slug: base, ...b});
  const actor = auditCtx(req, res).actorId;
  // A taken slug gets -2, -3 … so a new draft never fails on its address.
  for (let n = 1; ; n++) {
    try {
      await prisma.journalPost.create({data: {id, ...toRow({...post, slug: n === 1 ? base : `${base}-${n}`}), createdBy: actor, updatedBy: actor}});
      break;
    } catch (e) {
      if (!isUniqueViolation(e) || n >= 20) throw e;
    }
  }
  await audit(prisma, auditCtx(req, res), 'journal.create', 'journal_post', id, {title: b.title});
  send(res, {id}, 201);
});

route(r, {method: 'get', path: '/admin/journal/:id', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'One post, for editing'}, staff, async (req, res) => {
  noStore(res);
  send(res, withMedia(toPost(await load(param(req, 'id')))));
});

route(r, {method: 'patch', path: '/admin/journal/:id', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Save changes (optimistic version check)', body: C.JournalPostPatch}, staff, async (req, res) => {
  const {version, ...b} = parse(C.JournalPostPatch, req.body);
  const id = param(req, 'id');
  const out = await transaction(async (tx) => {
    const before = await tx.journalPost.findUnique({where: {id}});
    if (!before) throw notFound('Post');
    const merged = {...toPost(before), ...b};
    if (!ownMedia(id, merged)) throw new AppError('VALIDATION_FAILED', 422, 'An image belongs to another post. Upload it again here.');
    const problems = before.status === 'PUBLISHED' ? C.journalPublishProblems(merged) : [];
    if (problems.length) throw new AppError('PUBLISH_BLOCKED', 422, 'This post is live, so it must stay ready to publish.', problems);
    const n = await tx.journalPost.updateMany({where: {id, version}, data: {...toRow(merged), version: {increment: 1}, updatedBy: auditCtx(req, res).actorId}})
      .catch((e) => { if (isUniqueViolation(e)) throw new AppError('CONFLICT', 409, 'Another post already uses that web address. Change the slug.'); throw e; });
    if (n.count !== 1) throw stale();
    // A renamed post keeps its old address as a permanent redirect once it has been public; reusing an address removes
    // its redirect, and no post may take another post's old address.
    if (merged.slug !== before.slug) {
      const owner = await tx.journalRedirect.findUnique({where: {fromSlug: merged.slug}});
      if (owner && owner.postId !== id) throw new AppError('CONFLICT', 409, 'That web address used to belong to another post and still redirects there. Choose another.');
      if (owner) await tx.journalRedirect.delete({where: {fromSlug: merged.slug}});
      if (before.publishedAt) await tx.journalRedirect.upsert({where: {fromSlug: before.slug}, create: {fromSlug: before.slug, postId: id}, update: {postId: id}});
    }
    if (before.status === 'PUBLISHED') await refreshSite(tx);
    await audit(tx, auditCtx(req, res), 'journal.save', 'journal_post', id, {fields: Object.keys(b)});
    return {id, version: version + 1};
  });
  send(res, out);
});

const Versioned = z.object({version: z.number().int().min(0)});
route(r, {method: 'post', path: '/admin/journal/:id/publish', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Publish on the website (blocked until the essentials are there)', body: Versioned}, staff, async (req, res) => {
  const {version} = parse(Versioned, req.body);
  const id = param(req, 'id');
  const out = await transaction(async (tx) => {
    const p = await tx.journalPost.findUnique({where: {id}});
    if (!p) throw notFound('Post');
    const problems = C.journalPublishProblems(toPost(p));
    if (problems.length) throw new AppError('PUBLISH_BLOCKED', 422, 'This post is not ready to publish yet.', problems);
    const n = await tx.journalPost.updateMany({where: {id, version}, data: {status: 'PUBLISHED', publishedAt: p.publishedAt ?? new Date(), version: {increment: 1}, updatedBy: auditCtx(req, res).actorId}});
    if (n.count !== 1) throw stale();
    await refreshSite(tx);
    await audit(tx, auditCtx(req, res), 'journal.publish', 'journal_post', id, {slug: p.slug});
    return {id, version: version + 1, url: `/blog/${p.slug}`};
  });
  send(res, out);
});

route(r, {method: 'post', path: '/admin/journal/:id/unpublish', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Take a post off the website (kept as a draft)', body: Versioned}, staff, async (req, res) => {
  const {version} = parse(Versioned, req.body);
  const id = param(req, 'id');
  const out = await transaction(async (tx) => {
    const p = await tx.journalPost.findUnique({where: {id}});
    if (!p) throw notFound('Post');
    const n = await tx.journalPost.updateMany({where: {id, version}, data: {status: 'DRAFT', version: {increment: 1}, updatedBy: auditCtx(req, res).actorId}});
    if (n.count !== 1) throw stale();
    await refreshSite(tx);
    await audit(tx, auditCtx(req, res), 'journal.unpublish', 'journal_post', id, {slug: p.slug});
    return {id, version: version + 1};
  });
  send(res, out);
});

route(r, {method: 'delete', path: '/admin/journal/:id', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Delete a draft (published posts must be unpublished first)'}, staff, async (req, res) => {
  const id = param(req, 'id');
  const n = await prisma.journalPost.deleteMany({where: {id, status: 'DRAFT'}});
  if (n.count !== 1) throw new AppError('CONFLICT', 409, 'Only drafts can be deleted. Unpublish the post first.');
  await prisma.journalRedirect.deleteMany({where: {postId: id}});
  await audit(prisma, auditCtx(req, res), 'journal.delete', 'journal_post', id, {});
  send(res, {id});
});

const Presign = z.object({contentType: z.enum(IMAGE_TYPES)});
route(r, {method: 'post', path: '/admin/journal/:id/media/presign', access: 'STAFF:cms.write', tag: 'Admin journal', summary: 'Signed upload URL for a cover or article image', body: Presign}, staff, async (req, res) => {
  const {contentType} = parse(Presign, req.body);
  const id = param(req, 'id');
  await load(id);
  const upload = presignUpload(objectKeyFor('journal', id, ulid(), contentType), contentType);
  send(res, {...upload, publicUrl: mediaUrl(upload.objectKey)}, 201);
});

// ───────────── Website (public, cached)

const published = {status: 'PUBLISHED'} as const;

route(r, {method: 'get', path: '/site/journal', access: 'PUBLIC', tag: 'Content', summary: 'Published journal posts for the website, newest first'}, browseLimit, async (_req, res) => {
  const rows = await prisma.journalPost.findMany({where: published, orderBy: {publishedAt: 'desc'}, take: 200});
  publicCache(res, 60);
  send(res, rows.map((p) => {
    const {blocks: _blocks, faqs: _faqs, focusKeyword: _kw, id: _id, version: _v, status: _s, ...card} = withMedia(toPost(p));
    return card;
  }));
});

route(r, {method: 'get', path: '/site/journal/:slug', access: 'PUBLIC', tag: 'Content', summary: 'One published journal post for the website'}, browseLimit, async (req, res) => {
  const p = await prisma.journalPost.findFirst({where: {...published, slug: param(req, 'slug')}});
  if (!p) {
    // An old address of a renamed post: tell the website where it moved, so it can redirect permanently.
    const moved = await prisma.journalRedirect.findUnique({where: {fromSlug: param(req, 'slug')}});
    const target = moved && await prisma.journalPost.findFirst({where: {...published, id: moved.postId}, select: {slug: true}});
    if (!target) throw notFound('Post');
    publicCache(res, 60);
    return send(res, {movedTo: target.slug});
  }
  const {focusKeyword: _kw, id: _id, version: _v, status: _s, ...post} = withMedia(toPost(p));
  publicCache(res, 60);
  send(res, post);
});
