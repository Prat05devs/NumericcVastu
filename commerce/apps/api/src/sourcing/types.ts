import {FAMILIES, PURPOSES, RASHIS, Slug} from '@sc/contracts';
import {z} from 'zod';

/**
 * What we buy and what it sells for elsewhere. Two reviewed files feed this: the dealer's list (our buying cost) and a
 * snapshot of the rival shops' selling prices. These types live in the API, not in @sc/contracts, because contracts are
 * shipped to customers' browsers and buying costs must never be.
 */
export const RANGES = ['BRACELET', 'RUDRAKSHA', 'GEMSTONE', 'MALA', 'JAAP_MALA', 'PIECE', 'YANTRA', 'HOME'] as const;
export type Range = (typeof RANGES)[number];
export const RIVALS = ['astrotalk', 'gemsmantra', 'ratnaakrit'] as const;
export type Rival = (typeof RIVALS)[number];

/** Whose selling price each range follows (the owner's decision, 25 and 26 December 2026). Home goods have no rival to follow. */
export const RIVAL_OF: Record<Range, Rival | null> = {BRACELET: 'astrotalk', GEMSTONE: 'astrotalk', JAAP_MALA: 'astrotalk', PIECE: 'astrotalk', RUDRAKSHA: 'gemsmantra', MALA: 'gemsmantra', YANTRA: 'ratnaakrit', HOME: null};
/** Ranges too mixed for one price ladder: a tower and a ring do not share price points, so a piece no rival sells is priced from its cost. */
export const MIXED_RANGES: readonly Range[] = ['JAAP_MALA', 'PIECE', 'YANTRA', 'HOME'];

/** Whole rupees, the way both the dealer's list and the shops print them. Converted to paise for all arithmetic. */
const Rupees = z.number().int().positive().max(20_000_000);
const options = (code: string) => {
  const found = FAMILIES.flatMap((f) => f.attributes).find((a) => a.code === code)?.options;
  if (!found) throw new Error(`No options for attribute ${code}`);
  return z.enum(found as [string, ...string[]]);
};

/** One listing on a rival's shop. `price` is what a customer pays today, not the struck-out "was" price. */
export const RivalPrice = z.object({
  range: z.enum(RANGES),
  handle: Slug,
  title: z.string().min(1),
  price: Rupees,
  /** True when the shop shows "From": its larger or rarer sizes cost more. */
  from: z.boolean().default(false),
});
export type RivalPrice = z.infer<typeof RivalPrice>;
export const RivalFile = z.object({checkedOn: z.iso.date(), items: z.array(RivalPrice).min(1)});
export type RivalFile = z.infer<typeof RivalFile>;

/** One thing the dealer sells us. `rival` names the listing whose price it follows; leave it out when no shop sells it. */
const SupplierSize = z.object({
  label: z.string().min(1).max(60),
  mm: z.number().positive().optional(),
  /** Left out when we have not been told what it costs us: such a size can only follow a rival's price, and is flagged. */
  cost: Rupees.optional(),
  weightGrams: z.number().int().positive(),
  rival: Slug.optional(),
  /** Photo file name without its extension. */
  photo: z.string().optional(),
});
export type SupplierSize = z.infer<typeof SupplierSize>;

const words = {
  slug: Slug,
  title: z.string().min(3).max(200),
  summary: z.string().min(20).max(500),
  body: z.string().min(40),
  /** Shown among the shop's picks. */
  featured: z.boolean().default(false),
};
const stone = {stone: z.string().min(1), natural: options('natural_status').optional()};
const BRACELET = z.object({range: z.literal('BRACELET'), ...words, ...stone});
const RUDRAKSHA = z.object({range: z.literal('RUDRAKSHA'), ...words, mukhi: z.number().int().min(1).max(27), origin: options('rudraksha_origin').optional(), form: options('bead_type')});
const MALA = z.object({range: z.literal('MALA'), ...words, material: options('mala_material')});
const JAAP_MALA = z.object({range: z.literal('JAAP_MALA'), ...words, ...stone});
/** Any other crystal piece: jewellery, loose stones, and things for the home. */
const PIECE = z.object({range: z.literal('PIECE'), ...words, ...stone, form: options('product_form')});
const YANTRA = z.object({range: z.literal('YANTRA'), ...words, yantra: z.string().min(3), material: options('material').optional()});
const HOME = z.object({range: z.literal('HOME'), ...words, item: options('home_item')});
/** What a piece is, whether or not it has a price. */
export const CatalogueItem = z.discriminatedUnion('range', [BRACELET, RUDRAKSHA, MALA, JAAP_MALA, PIECE, YANTRA, HOME]);
export type CatalogueItem = z.infer<typeof CatalogueItem>;

const bought = {
  /** Things the dealer has not told us. Customers see "Not stated by supplier" until they are cleared. */
  askDealer: z.array(z.string()).default([]),
  sizes: z.array(SupplierSize).min(1),
  /** Further photos of the whole product, shown after the first. */
  morePhotos: z.array(z.string()).default([]),
};
export const SupplierItem = z.discriminatedUnion('range', [BRACELET.extend(bought), RUDRAKSHA.extend(bought), MALA.extend(bought), JAAP_MALA.extend(bought), PIECE.extend(bought), YANTRA.extend(bought), HOME.extend(bought)]);
export type SupplierItem = z.infer<typeof SupplierItem>;
export const SupplierFile = z.object({items: z.array(SupplierItem).min(1)});
export type SupplierFile = z.infer<typeof SupplierFile>;

/** A piece without a set price. The first kind states its category and links itself; the others are described like priced ones. */
const photos = {photos: z.array(z.string()).min(1)};
export const EnquiryItem = z.union([
  z.object({
    category: Slug, ...words, ...photos, attributes: z.record(z.string(), z.string()),
    purposes: z.array(z.enum(PURPOSES.map((p) => p.label))).default([]), rashis: z.array(z.enum(RASHIS.map((r) => r.label))).default([]), mulanks: z.array(z.number().int().min(1).max(9)).default([]),
  }),
  JAAP_MALA.extend(photos), PIECE.extend(photos), YANTRA.extend(photos),
]);
export const EnquiryFile = z.object({items: z.array(EnquiryItem)});

/** Why a price needs a person to look at it before it goes live. */
export type PriceWarning = 'LOW_MARGIN' | 'COST_FAR_BELOW_RIVAL' | 'COST_UNKNOWN';

/** A size with its selling price: either the rival's own, or a suggestion because the rival does not sell it. */
export type PricedSize = {size: SupplierSize; pricePaise: bigint; marginPaise: bigint | null; warnings: PriceWarning[]} & (
  | {basis: 'MATCHED'; rival: RivalPrice}
  | {basis: 'SUGGESTED'}
);
