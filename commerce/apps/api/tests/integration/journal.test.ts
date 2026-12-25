/**
 * Journal (blog) for the main website: drafts, optimistic saves, safe content, publishing rules, image ownership,
 * what the public endpoints reveal, and the website refresh job.
 */
import {describe, expect, it} from 'vitest';
import {Client, prisma, staff} from '../support/helpers.js';
import {solidPng} from '../../src/scripts/png.js';

const png = solidPng(32, 32, [90, 40, 140], [120, 60, 170]);
const words = (n: number) => Array.from({length: n}, (_, i) => `word${i}`).join(' ');

async function uploadImage(c: Client, postId: string) {
  const pre = await c.post(`/admin/journal/${postId}/media/presign`, {contentType: 'image/png'});
  expect(pre.status).toBe(201);
  const put = await c.raw('put', new URL(pre.body.data.url).pathname.replace('/api/v1', ''), png, {'Content-Type': 'image/png'});
  expect(put.status).toBe(201);
  return pre.body.data.objectKey as string;
}

describe('journal', () => {
  it('runs a post from draft to the website and back', async () => {
    const editor = await staff('MARKETING');
    const pub = await new Client().init();

    const a = await editor.post('/admin/journal', {title: 'Numerology for Beginners', category: 'Numerology'});
    const b = await editor.post('/admin/journal', {title: 'Numerology for Beginners', category: 'Numerology'});
    expect(a.status).toBe(201);
    const [first, second] = await Promise.all([editor.get(`/admin/journal/${a.body.data.id}`), editor.get(`/admin/journal/${b.body.data.id}`)]);
    expect(first.body.data.slug).toBe('numerology-for-beginners');
    expect(second.body.data.slug).toBe('numerology-for-beginners-2');
    const id = a.body.data.id as string;

    // Unsafe links and other posts' images are refused; a stale version is rejected.
    expect((await editor.patch(`/admin/journal/${id}`, {version: 0, blocks: [{type: 'paragraph', text: 'Click [here](javascript:alert(1))'}]})).status).toBe(422);
    const foreign = await uploadImage(editor, b.body.data.id);
    expect((await editor.patch(`/admin/journal/${id}`, {version: 0, blocks: [{type: 'image', objectKey: foreign, alt: 'Someone else’s photo', caption: ''}]})).status).toBe(422);
    expect((await editor.patch(`/admin/journal/${id}`, {version: 7, title: 'Too late'})).body.error.code).toBe('STALE_VERSION');

    // Not ready: publishing lists what is missing.
    const blocked = await editor.post(`/admin/journal/${id}/publish`, {version: 0});
    expect(blocked.body.error.code).toBe('PUBLISH_BLOCKED');
    expect(blocked.body.error.details.length).toBeGreaterThanOrEqual(2);

    const cover = await uploadImage(editor, id);
    const saved = await editor.patch(`/admin/journal/${id}`, {
      version: 0, focusKeyword: 'numerology for beginners', tags: ['Lo Shu grid', 'Mulank'],
      summary: 'A clear starting point in numerology: what your birth date and name numbers mean, and how to read them.',
      cover: {objectKey: cover, alt: 'Adarshh Panndey teaching a numerology class', title: 'Numerology 101', subtitle: 'Start here'},
      blocks: [{type: 'heading', level: 2, text: 'Where to begin'}, {type: 'paragraph', text: `**Start** with your [Mulank](/numerology-calculator). ${words(200)}`}],
      faqs: [{question: 'What is a Mulank?', answer: 'The day of the month you were born, reduced to one digit.'}],
    });
    expect(saved.status).toBe(200);
    expect(saved.body.data.version).toBe(1);

    // An uploaded photo is public; one whose file is gone is "not found", and that answer is never cached.
    expect((await pub.get(`/media/${cover}`)).status).toBe(200);
    const gone = await pub.get(`/media/${cover.replace(/[^/]+$/, '01MAMA0999DVMPVR6SXZ029NYF.webp')}`);
    expect([gone.status, gone.headers['cache-control']]).toEqual([404, 'no-store']);

    // Drafts never reach the website.
    expect((await pub.get('/site/journal/numerology-for-beginners')).status).toBe(404);

    const published = await editor.post(`/admin/journal/${id}/publish`, {version: 1});
    expect(published.status).toBe(200);
    const list = await pub.get('/site/journal');
    const card = list.body.data.find((p: {slug: string}) => p.slug === 'numerology-for-beginners');
    expect(card.cover.url).toContain(cover);
    expect(card).not.toHaveProperty('blocks');
    const page = await pub.get('/site/journal/numerology-for-beginners');
    expect(page.body.data.blocks[1].text).toContain('[Mulank](/numerology-calculator)');
    expect(page.body.data.faqs).toHaveLength(1);
    for (const hidden of ['focusKeyword', 'id', 'version', 'status']) expect(page.body.data).not.toHaveProperty(hidden);
    expect(await prisma.jobOutbox.count({where: {type: 'site.revalidate'}})).toBeGreaterThanOrEqual(1);

    // Bad addresses are refused; renaming a live post keeps its old address as a redirect.
    for (const bad of ['blog-numerology', 'Numerology-Beginners', 'a'.repeat(61)]) expect((await editor.patch(`/admin/journal/${id}`, {version: 2, slug: bad})).status, bad).toBe(422);
    expect((await editor.patch(`/admin/journal/${id}`, {version: 2, slug: 'numerology-basics'})).body.data.version).toBe(3);
    expect((await pub.get('/site/journal/numerology-for-beginners')).body.data).toEqual({movedTo: 'numerology-basics'});
    expect((await editor.patch(`/admin/journal/${b.body.data.id}`, {version: 0, slug: 'numerology-for-beginners'})).body.error.code).toBe('CONFLICT');
    expect((await editor.patch(`/admin/journal/${id}`, {version: 3, slug: 'numerology-for-beginners'})).status).toBe(200);
    expect(await prisma.journalRedirect.count({where: {postId: id, fromSlug: 'numerology-for-beginners'}})).toBe(0);
    expect((await pub.get('/site/journal/numerology-basics')).body.data).toEqual({movedTo: 'numerology-for-beginners'});

    // A live post cannot be edited into an unpublishable state.
    expect((await editor.patch(`/admin/journal/${id}`, {version: 4, cover: null})).body.error.code).toBe('PUBLISH_BLOCKED');

    // Published posts cannot be deleted; unpublishing takes them off the website.
    expect((await editor.delete(`/admin/journal/${id}`)).status).toBe(409);
    expect((await editor.post(`/admin/journal/${id}/unpublish`, {version: 4})).status).toBe(200);
    expect((await pub.get('/site/journal/numerology-for-beginners')).status).toBe(404);
    expect((await editor.delete(`/admin/journal/${id}`)).status).toBe(200);
    expect((await editor.delete(`/admin/journal/${b.body.data.id}`)).status).toBe(200);
  });

  it('keeps the journal to staff who may write content', async () => {
    const support = await staff('SUPPORT');
    expect((await support.get('/admin/journal')).status).toBe(403);
    const anon = await new Client().init();
    expect((await anon.post('/admin/journal', {title: 'Sneaky post', category: 'Numerology'})).status).toBe(401);
  });
});
