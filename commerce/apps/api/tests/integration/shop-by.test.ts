/** Shopping by purpose, Rashi and Mulank; pieces whose price is asked on WhatsApp; and the photos carts and orders show. */
import {beforeAll, describe, expect, it} from 'vitest';
import {Client, cartWith, checkout, configureShipping, prisma, product, staff} from '../support/helpers.js';
import {ulid} from '../../src/lib/ids.js';
import {resetRateLimits} from '../../src/middleware/core.js';

let editor: Awaited<ReturnType<typeof staff>>;
const shopper = new Client();
const category = (slug: string) => prisma.category.findUniqueOrThrow({where: {slug}});
const slugs = async (query: string) => ((await shopper.get(`/products?limit=50&${query}`)).body.data as {slug: string}[]).map((p) => p.slug);
const addPhoto = (productId: string) => { const objectKey = `products/${productId}/${ulid()}.jpg`; return prisma.productMedia.create({data: {id: ulid(), productId, objectKey, altText: 'Test photo', position: 0, visibility: 'PUBLIC', authorized: true}}); };

/** A draft made the way the back office makes it. */
async function draft(more: Record<string, unknown>) {
  const slug = `shop-by-${ulid().toLowerCase()}`;
  const made = await editor.post('/admin/products', {categoryId: (await category('crystals')).id, title: 'Shop by test', slug, shortDescription: 'A piece used only in this test.', body: 'A piece used only in this test, described at some length.', returnEligible: false, attributes: {crystal_mineral: 'Test Stone', product_form: 'Bracelet', natural_status: 'Natural'}, ...more});
  expect(made.status).toBe(201);
  return {id: made.body.data.id as string, slug};
}
const publish = (id: string) => editor.post(`/admin/products/${id}/publish`, {});

beforeAll(async () => { await configureShipping(); editor = await staff('OWNER'); });

describe('details that hold several answers', () => {
  it('finds a piece by any one of its answers, and only by whole answers', async () => {
    const {id, slug} = await draft({productType: 'ENQUIRY', attributes: {crystal_mineral: 'Test Stone', product_form: 'Bracelet', natural_status: 'Natural', purpose: 'Calm and patience, Focus and study', rashi: 'Leo (Simha)', mulank: '1, 3'}});
    await addPhoto(id);
    expect((await publish(id)).status).toBe(200);
    for (const q of ['attr_purpose=calm and patience', 'attr_purpose=focus and study', 'attr_rashi=leo (simha)', 'attr_mulank=3', 'attr_mulank=2,3']) expect(await slugs(q), q).toContain(slug);
    for (const q of ['attr_purpose=calm', 'attr_purpose=love and relationships', 'attr_mulank=2', 'attr_mulank=%25', 'attr_rashi=leo (simha)&attr_mulank=2']) expect(await slugs(q), q).not.toContain(slug);
  });
  it('refuses an answer that is not on the list', async () => {
    const res = await editor.post('/admin/products', {categoryId: (await category('crystals')).id, title: 'Shop by test', slug: `x-${ulid().toLowerCase()}`, attributes: {purpose: 'Calm and patience, Guaranteed wealth'}});
    expect(res.status).toBe(422);
  });
  it('offers a filter value only when a published piece has it', async () => {
    const filters = async () => ((await shopper.get('/categories')).body.data as {slug: string; products: number; filters: {code: string; options: {value: string}[]}[]}[]).find((c) => c.slug === 'malas')!;
    expect(await filters()).toMatchObject({products: 0, filters: []});
    const {id} = await draft({categoryId: (await category('malas')).id, productType: 'ENQUIRY', attributes: {mala_material: 'Tulsi', purpose: 'Prayer and intuition'}});
    expect((await filters()).filters).toEqual([]); // still a draft
    await addPhoto(id); await publish(id);
    const after = await filters();
    expect(after.products).toBe(1);
    expect(after.filters.map((f) => [f.code, f.options.map((o) => o.value)])).toEqual(expect.arrayContaining([['mala_material', ['tulsi']], ['purpose', ['prayer and intuition']]]));
  });
});

describe('a piece whose price is asked on WhatsApp', () => {
  it('is listed without a price, sorts after priced pieces, and cannot be bought', async () => {
    const {id, slug} = await draft({productType: 'ENQUIRY'});
    expect((await publish(id)).status).toBe(422); // no photo yet
    await addPhoto(id);
    expect((await publish(id)).status).toBe(200);
    const listed = (await shopper.get('/products?limit=50&sort=price_asc')).body.data as {slug: string; fromPricePaise: string | null}[];
    expect(listed.find((p) => p.slug === slug)).toMatchObject({fromPricePaise: null, productType: 'ENQUIRY', available: true});
    const firstWithout = listed.findIndex((p) => p.fromPricePaise === null);
    expect(listed.slice(firstWithout).every((p) => p.fromPricePaise === null)).toBe(true);
    expect((await shopper.get(`/products/${slug}`)).body.data).toMatchObject({productType: 'ENQUIRY', variants: []});
  });
});

describe('our picks', () => {
  it('come first when staff mark them', async () => {
    const plain = await draft({productType: 'ENQUIRY'}), pick = await draft({productType: 'ENQUIRY', featured: true});
    for (const p of [pick, plain]) { await addPhoto(p.id); await publish(p.id); } // the plain one is newer
    const order = await slugs('sort=featured');
    expect(order.indexOf(pick.slug)).toBeLessThan(order.indexOf(plain.slug));
  });
});

describe('sections', () => {
  it('a section shows what its own sub-sections hold, and opens with one of each', async () => {
    const details = {yantras: {yantra_name: 'Test yantra', material: 'Silver'}, 'vaastu-and-home': {crystal_mineral: 'Test Stone', product_form: 'Pyramid', natural_status: 'Natural'}};
    const made: {id: string; slug: string}[] = [];
    for (const slug of ['yantras', 'vaastu-and-home', 'yantras', 'vaastu-and-home'] as const) made.push(await draft({categoryId: (await category(slug)).id, productType: 'ENQUIRY', featured: true, attributes: details[slug]}));
    for (const p of made) { await addPhoto(p.id); expect((await publish(p.id)).status).toBe(200); }
    const listed = ((await shopper.get('/products?limit=50&category=vaastu-and-home&sort=featured')).body.data as {slug: string; category: string}[]).filter((p) => made.some((m) => m.slug === p.slug));
    expect(listed).toHaveLength(4);
    expect(new Set(listed.slice(0, 2).map((p) => p.category))).toEqual(new Set(['yantras', 'vaastu-and-home']));
    expect((await slugs('category=yantras')).filter((s) => made.some((m) => m.slug === s))).toHaveLength(2);
  });
  it('names each filter value once, even when several sub-sections use it', async () => {
    for (const slug of ['crystals', 'vaastu-and-home']) {
      const {id} = await draft({categoryId: (await category(slug)).id, productType: 'ENQUIRY', attributes: {crystal_mineral: 'Shared Stone', product_form: 'Pyramid', natural_status: 'Natural'}});
      await addPhoto(id); expect((await publish(id)).status).toBe(200);
    }
    const crystals = ((await shopper.get('/categories')).body.data as {slug: string; filters: {code: string; options: {value: string}[]}[]}[]).find((c) => c.slug === 'crystals')!;
    const values = crystals.filters.find((f) => f.code === 'crystal_mineral')!.options.map((o) => o.value);
    expect(values.filter((v) => v === 'shared stone')).toHaveLength(1);
  });
});

describe('photos beside each line', () => {
  it('are sent with the cart and with the order', async () => {
    const {productId, variantId} = await product({stock: 3});
    const {objectKey} = await addPhoto(productId);
    const {c, cartId} = await cartWith(variantId);
    expect((await c.get(`/carts/${cartId}`)).body.data.items[0].image).toContain(objectKey);
    const {orderId, orderAccessToken} = (await checkout(c, cartId)).body.data;
    expect((await c.get(`/orders/${orderId}`, {'X-Order-Token': orderAccessToken})).body.data.lines[0].image).toContain(objectKey);
  });
});

describe('the shop’s own server', () => {
  it('has a larger allowance than one visitor, but only with the shared secret', async () => {
    resetRateLimits();
    const limit = async (headers: Record<string, string>) => Number((await shopper.get('/categories', {'X-Test-Rate-Limit': 'on', ...headers})).headers['ratelimit-limit']);
    expect(await limit({})).toBe(300);
    expect(await limit({'X-Web-Key': 'a-guess'})).toBe(300);
    expect(await limit({'X-Web-Key': process.env['WEB_REVALIDATE_SECRET']!})).toBe(6000);
  });
  it('passes on who the visitor is, so shoppers do not share one limit, and nobody else can claim an address', async () => {
    resetRateLimits();
    const secret = process.env['WEB_REVALIDATE_SECRET']!;
    const left = async (headers: Record<string, string>) => { const h = (await shopper.get('/categories', {'X-Test-Rate-Limit': 'on', ...headers})).headers; return [h['ratelimit-limit'], h['ratelimit-remaining']]; };
    const visitor = (address: string, key = secret) => ({'X-Web-Key': key, 'X-Visitor-Address': address});
    expect(await left(visitor('203.0.113.1'))).toEqual(['300', '299']);
    expect(await left(visitor('203.0.113.2'))).toEqual(['300', '299']);
    expect(await left(visitor('203.0.113.1'))).toEqual(['300', '298']);
    expect(await left({})).toEqual(['300', '299']);
    expect(await left(visitor('203.0.113.9', 'a-guess'))).toEqual(['300', '298']); // counted with the caller itself
    expect(await left(visitor('not an address'))).toEqual(['300', '297']);
  });
});
