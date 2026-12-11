import {test, expect} from '@playwright/test';

/**
 * SEO checks on every page in the XML sitemap, read from the server HTML (what search engines and AI crawlers get):
 * one H1, title ≤ 60 and meta description ≤ 155 characters, a canonical on the page's own www.numericcvaastu.com
 * address, JSON-LD that parses and has the expected types, no "undefined" / "null" / "NaN" or run-together prices
 * ("₹399$10") in the text, an alt attribute on every image, and lowercase hyphenated slugs (≤ 60 characters).
 * Every problem on every page is listed at the end, not just the first one.
 */
const ORIGIN = 'https://www.numericcvaastu.com';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const BLOCK = /<\/?(?:p|div|li|ul|ol|dl|dt|dd|td|th|tr|table|h[1-6]|br|hr|section|article|header|footer|nav|main|aside|figure|figcaption|blockquote|details|summary|form|label|option|button)\b[^>]*>/gi;

/** Structured data each kind of page must carry (besides the site-wide graph). */
const expectedTypes = (path) => {
  if (/^\/consultations\/[^/]+$/.test(path)) return ['Service'];
  if (/^\/courses\/[^/]+$/.test(path)) return ['Course'];
  if (/^\/blog\/[^/]+$/.test(path)) return ['BlogPosting'];
  if (path === '/numerology-calculator' || path === '/vedic-numerology-calculator') return ['WebApplication', 'FAQPage'];
  if (path === '/faq') return ['FAQPage'];
  if (path === '/') return ['LocalBusiness', 'Person', 'WebSite'];
  return [];
};

const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' '};
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(Number.parseInt(e.slice(e[1] === 'x' ? 2 : 1), e[1] === 'x' ? 16 : 10)) : entities[e] ?? m);

/** Every @type in a JSON-LD value, through @graph and nested objects. */
const typesIn = (node, out = new Set()) => {
  if (Array.isArray(node)) node.forEach((n) => typesIn(n, out));
  else if (node && typeof node === 'object') {
    [].concat(node['@type'] ?? []).forEach((t) => out.add(t));
    Object.values(node).forEach((v) => typesIn(v, out));
  }
  return out;
};

export function auditHtml(path, html) {
  const problems = [];
  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1s !== 1) problems.push(`${h1s} H1 headings (need exactly 1)`);

  const title = decode(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
  if (!title) problems.push('no <title>');
  else if (title.length > 60) problems.push(`title is ${title.length} characters (max 60): "${title}"`);

  const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  if (!description) problems.push('no meta description');
  else if (description.length > 155) problems.push(`meta description is ${description.length} characters (max 155)`);

  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
  const own = path === '/' ? [ORIGIN, `${ORIGIN}/`] : [`${ORIGIN}${path}`];
  if (!own.includes(canonical)) problems.push(`canonical is ${canonical ?? 'missing'}, expected ${own[0]}`);

  const types = new Set();
  for (const [, body] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { typesIn(JSON.parse(body), types); } catch (error) { problems.push(`JSON-LD does not parse: ${error.message}`); }
  }
  for (const type of expectedTypes(path)) if (!types.has(type)) problems.push(`JSON-LD has no ${type}`);

  // Text as crawlers extract it (like textContent): block elements separate words, inline tags do not, so two
  // spans side by side ("₹399" + "$10") read as one run, while two table cells do not.
  const text = decode(html.replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, ' ').replace(BLOCK, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
  for (const bad of text.match(/\b(undefined|null|NaN)\b/g) ?? []) problems.push(`page text contains "${bad}"`);
  for (const run of text.match(/[₹$€£][\d,.]*\d(?:US)?[₹$€£]\d/g) ?? []) problems.push(`prices run together: "${run}"`);

  const noAlt = (html.match(/<img\b[^>]*>/g) ?? []).filter((img) => !/\salt=/.test(img));
  if (noAlt.length) problems.push(`${noAlt.length} image(s) without alt: ${noAlt[0].slice(0, 120)}`);

  for (const segment of path.split('/').filter(Boolean)) {
    if (!SLUG.test(segment) || segment.length > 60) problems.push(`slug "${segment}" is not lowercase-hyphenated or is over 60 characters`);
  }
  if (/^\/blog\/blog-/.test(path)) problems.push('blog slug starts with "blog-"');
  return problems;
}

test('every sitemap page passes the SEO checks', async ({request}) => {
  test.setTimeout(10 * 60_000);
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc.replace(ORIGIN, '') || '/');
  expect(paths.length).toBeGreaterThan(30);

  const report = [];
  for (const path of paths) {
    const res = await request.get(path, {maxRedirects: 0});
    if (res.status() !== 200) { report.push(`${path}: HTTP ${res.status()}`); continue; }
    for (const problem of auditHtml(path, await res.text())) report.push(`${path}: ${problem}`);
  }
  expect(report, report.join('\n')).toEqual([]);
});
