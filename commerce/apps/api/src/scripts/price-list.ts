/**
 * Works out selling prices for everything the dealer supplies (see docs/runbooks/catalogue-import.md).
 *   pnpm --filter api price-list
 * Reads  private/catalogue/supplier.json (our costs) and rivals.json (rival shops' prices).
 * Writes private/catalogue/price-review.csv, to check by eye, and products.json, to import in the back office.
 * Adds the pieces in enquiry.json, which have no price: buyers ask for it on WhatsApp.
 * Costs appear only in the review sheet. The whole folder is ignored by git.
 */
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {NOT_STATED, ProductImport, SECTIONS} from '@sc/contracts';
import {csv} from '../lib/csv.js';
import {guidanceFor, type Guidance} from '../sourcing/guidance.js';
import {priceItem} from '../sourcing/pricing.js';
import {EnquiryFile, RIVAL_OF, RivalFile, SupplierFile, type CatalogueItem, type PricedSize, type PriceWarning, type SupplierItem} from '../sourcing/types.js';

const folder = resolve(import.meta.dirname, '../../../../private/catalogue');
const readJson = async (name: string): Promise<unknown> => JSON.parse(await readFile(join(folder, name), 'utf8'));

const WARNING: Record<PriceWarning, string> = {
  LOW_MARGIN: 'Under ₹250 left after the cost',
  COST_UNKNOWN: 'Our cost is not known: check that this price covers it',
  COST_FAR_BELOW_RIVAL: 'Dealer cost is far below the rival price: check grade and certificate',
};
const photoFiles = new Set(await readdir(join(folder, 'photos')).catch(() => []));
const hasPhoto = (size: PricedSize['size']) => size.photo !== undefined && photoFiles.has(`${size.photo}.jpg`);
const CATEGORY: Record<Exclude<CatalogueItem['range'], 'PIECE'>, string> = {BRACELET: 'crystals', RUDRAKSHA: 'rudraksha', MALA: 'malas', JAAP_MALA: 'malas', YANTRA: 'yantras', HOME: 'sprays-and-sage'};
const categoryOf = (item: CatalogueItem) => (item.range === 'PIECE' ? SECTIONS.find((s) => s.forms.some((f) => f === item.form))?.slug ?? 'crystals' : CATEGORY[item.range]);
const rupees = (paise: bigint) => Number(paise / 100n);
const sku = (item: SupplierItem, size: PricedSize['size']) => `${item.slug}-${size.label}`.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 64);

/** A detail the dealer has not given us is stated as such. Nothing is called certified without a report we have checked. */
const guidance = ({purposes, rashis, mulanks}: Guidance) => Object.fromEntries(Object.entries({purpose: purposes.join(', '), rashi: rashis.join(', '), mulank: mulanks.join(', ')}).filter(([, v]) => v));
function facts(item: CatalogueItem): Record<string, string | number> {
  if (item.range === 'BRACELET' || item.range === 'PIECE') return {crystal_mineral: item.stone, product_form: item.range === 'PIECE' ? item.form : 'Bracelet', natural_status: item.natural ?? NOT_STATED};
  if (item.range === 'JAAP_MALA') return {mala_material: 'Crystal', mala_stone: item.stone, mala_natural_status: item.natural ?? NOT_STATED};
  if (item.range === 'YANTRA') return {yantra_name: item.yantra, material: item.material ?? NOT_STATED};
  if (item.range === 'HOME') return {home_item: item.item};
  if (item.range === 'MALA') return {mala_material: item.material};
  return {mukhi_count: item.mukhi, bead_type: item.form, rudraksha_origin: item.origin ?? NOT_STATED, certification_status: 'None'};
}
/** Bead size belongs to the size being sold, so the shop's bead-size filter finds every one of them. */
const BEAD_SIZE: Partial<Record<SupplierItem['range'], string>> = {BRACELET: 'bead_size_mm', PIECE: 'bead_size_mm', RUDRAKSHA: 'bead_diameter_mm'};
const beadSize = (item: SupplierItem, {mm}: PricedSize['size']): Record<string, number> => { const code = BEAD_SIZE[item.range]; return mm && code ? {[code]: mm} : {}; };

function toProduct(item: SupplierItem, priced: PricedSize[], shown: PricedSize[]): ProductImport['products'][number] {
  return {
    category: categoryOf(item), slug: item.slug, title: item.title, productType: 'PRODUCT', shortDescription: item.summary, body: item.body, featured: item.featured, attributes: {...facts(item), ...guidance(guidanceFor(item))},
    variants: priced.map((p) => ({sku: sku(item, p.size), title: p.size.label, options: {size: p.size.label}, pricePaise: p.pricePaise.toString(), weightGrams: p.size.weightGrams, uniqueSpecimen: false, attributes: beadSize(item, p.size)})),
    // One photo stands for the whole product; several are each tied to the size they show.
    photos: [
      ...shown.map((p) => ({file: `${p.size.photo}.jpg`, ...(shown.length > 1 ? {alt: `${item.title}, ${p.size.label}`, sku: sku(item, p.size)} : {alt: item.title})})),
      ...item.morePhotos.map((photo, i) => ({file: `${photo}.jpg`, alt: `${item.title}, photo ${shown.length + i + 1}`})),
    ],
  };
}

const supplier = SupplierFile.parse(await readJson('supplier.json'));
const rivals = RivalFile.parse(await readJson('rivals.json'));
const rows: unknown[][] = [['Product', 'Size', 'Dealer cost ₹', 'Selling price ₹', 'Left after cost ₹', 'Price from', 'Rival listing', 'Check', 'Ask the dealer', 'Photo']];
const products: ProductImport['products'] = [];
const enquiry = EnquiryFile.parse(await readJson('enquiry.json').catch(() => ({items: []})));
for (const item of enquiry.items) {
  const {slug, title, body, featured} = item;
  const [category, details, links] = 'range' in item ? [categoryOf(item), facts(item), guidanceFor(item)] as const : [item.category, item.attributes, item] as const;
  const photos = item.photos.map((p, i) => ({file: `${p}.jpg`, alt: item.photos.length > 1 ? `${title}, photo ${i + 1}` : title}));
  products.push({category, slug, title, body, featured, productType: 'ENQUIRY', shortDescription: item.summary, attributes: {...details, ...guidance(links)}, variants: [], photos});
}
const count = {matched: 0, suggested: 0, warnings: 0};
for (const item of supplier.items) {
  const priced = priceItem(item, rivals);
  const shown = priced.filter((p) => hasPhoto(p.size));
  products.push(toProduct(item, priced, shown));
  for (const p of priced) {
    count[p.basis === 'MATCHED' ? 'matched' : 'suggested']++;
    if (p.warnings.length) count.warnings++;
    rows.push([item.title, p.size.label, p.size.cost ?? '', rupees(p.pricePaise), p.marginPaise === null ? '' : rupees(p.marginPaise), p.basis === 'MATCHED' ? RIVAL_OF[item.range] : `our suggestion (${RIVAL_OF[item.range] ? `${RIVAL_OF[item.range]} does not sell it` : 'nobody to compare with'})`,
      p.basis === 'MATCHED' ? p.rival.title : '', p.warnings.map((w) => WARNING[w]).join('; '), item.askDealer.join(' '), hasPhoto(p.size) ? p.size.photo : shown.length === 1 ? shown[0]!.size.photo : 'needed']);
  }
}
/**
 * The last product in the file is the newest arrival. Kinds take turns, so the shop's first pages show some of everything;
 * within a kind, pieces with a price come before those sold by enquiry.
 */
const placed = new Map<string, number>();
const shelved = products.reverse().map((product) => {
  const kind = `${product.category} ${product.attributes['product_form'] ?? ''}`;
  const place = placed.get(kind) ?? 0;
  placed.set(kind, place + 1);
  return {product, place};
}).sort((a, b) => b.place - a.place).map((x) => x.product);
await writeFile(join(folder, 'price-review.csv'), csv(rows));
await writeFile(join(folder, 'products.json'), JSON.stringify(ProductImport.parse({products: shelved}), null, 1));
console.log(`${products.length} products, ${rows.length - 1} sizes: ${count.matched} at the rival's price, ${count.suggested} suggested, ${count.warnings} to check; ${enquiry.items.length} by enquiry. Rival prices from ${rivals.checkedOn}.`);
