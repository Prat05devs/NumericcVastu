/**
 * Writes smaller copies of every photo in public/images for responsive images: public/images/w256, w640 and w1080
 * mirror the folder tree, each file at most that wide (a smaller original is copied as it is, so every size exists).
 * src/lib/imageLoader.js points next/image at them. The hosting cannot resize images itself (no sharp on Hostinger),
 * so run this locally after adding or replacing photos, and commit the result:
 *
 *   node scripts/image-sizes.mjs            (only missing or outdated copies)
 *   node scripts/image-sizes.mjs --check    (list missing copies and fail; runs before every build, needs no sharp)
 *   node scripts/image-sizes.mjs --out DIR  (write somewhere else, e.g. to measure)
 */
import {mkdir, readdir, stat} from 'node:fs/promises';
import {dirname, join, relative} from 'node:path';

export const WIDTHS = [256, 640, 1080];
const ROOT = 'public/images';
const outArg = process.argv.indexOf('--out');
const OUT = outArg > 0 ? process.argv[outArg + 1] : ROOT;
const SIZE_DIR = /^w\d+$/;
// Not shown on any page (a source library of event photos), so not resized.
const SKIP = new Set(['Picflow Images Oct 5']);

async function* photos(dir) {
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) { if (!(dir === ROOT && (SIZE_DIR.test(entry.name) || SKIP.has(entry.name)))) yield* photos(path); }
    else if (/\.(webp|jpe?g|png)$/i.test(entry.name)) yield path;
  }
}

if (process.argv.includes('--check')) {
  const missing = [];
  for await (const src of photos(ROOT)) for (const w of WIDTHS) if (!(await stat(join(ROOT, `w${w}`, relative(ROOT, src))).catch(() => null))) missing.push(`${src} (w${w})`);
  if (missing.length) {
    console.error(`Missing resized photos (${missing.length}); run: node scripts/image-sizes.mjs\n  ${missing.slice(0, 20).join('\n  ')}`);
    process.exit(1);
  }
  console.log('Every photo has its resized copies.');
  process.exit(0);
}

const {default: sharp} = await import('sharp');
let written = 0, bytes = 0;
for await (const src of photos(ROOT)) {
  const {mtimeMs} = await stat(src);
  const image = sharp(src);
  const {width} = await image.metadata();
  for (const w of WIDTHS) {
    const target = join(OUT, `w${w}`, relative(ROOT, src));
    const existing = await stat(target).catch(() => null);
    if (existing && existing.mtimeMs >= mtimeMs) continue;
    await mkdir(dirname(target), {recursive: true});
    // Same file name and format, so the loader only swaps the folder.
    const resized = image.clone().resize({width: Math.min(w, width), withoutEnlargement: true});
    const encoded = /\.png$/i.test(src) ? resized.png({compressionLevel: 9, palette: true}) : /\.jpe?g$/i.test(src) ? resized.jpeg({quality: 78, mozjpeg: true}) : resized.webp({quality: 78});
    const info = await encoded.toFile(target);
    written++; bytes += info.size;
  }
}
console.log(`${written} sized copies written (${Math.round(bytes / 1048576)} MB) under ${OUT}/w{${WIDTHS.join(',')}}`);
