import {MIXED_RANGES, type PricedSize, type PriceWarning, type RivalFile, type RivalPrice, type SupplierItem, type SupplierSize} from './types.js';

/** Delivery is included in our prices. With less than this left after the cost, packing, delivery and payment fees can eat the sale. */
const MIN_MARGIN = 250_00n;
/** A cost this many times below the rival's price suggests it is not the same grade, or not genuine. */
const FAR_BELOW = 8n;
/** Where the rival sells nothing comparable: the first of its own price points that keeps this share for us. */
const SUGGEST_MARGIN_PERCENT = 45n;
/** The rival has few prices for costly stones. Rather than jump this far to the next one, stop at the next ₹500, less ₹1. */
const LARGEST_JUMP = 1000_00n;
const STEP = 500_00n;
/** Pieces with no price ladder to follow are priced from their cost alone, to the next ₹100, less ₹1. */
const FINE_STEP = 100_00n;

const paise = (rupees: number) => BigInt(rupees) * 100n;

function warningsFor(cost: bigint, price: bigint): PriceWarning[] {
  const found: PriceWarning[] = [];
  if (price - cost < MIN_MARGIN) found.push('LOW_MARGIN');
  if (cost * FAR_BELOW < price) found.push('COST_FAR_BELOW_RIVAL');
  return found;
}

/** Prices every size of an item, in the order listed: one that costs us more than the one before also sells for more. */
export function priceItem(item: SupplierItem, rivals: RivalFile): PricedSize[] {
  const range = rivals.items.filter((r) => r.range === item.range);
  const points = MIXED_RANGES.includes(item.range) ? [] : [...new Set(range.map((r) => paise(r.price)))].sort((a, b) => (a < b ? -1 : 1));
  const priced: PricedSize[] = [];
  for (const size of item.sizes) priced.push(size.rival ? matched(item, size, size.rival, range) : suggested(item, size, points, priced.at(-1)));
  return priced;
}

function matched(item: SupplierItem, size: SupplierSize, handle: string, range: RivalPrice[]): PricedSize {
  const rival = range.find((r) => r.handle === handle);
  if (!rival) throw new Error(`${item.slug}: no ${item.range} listing "${handle}" in the rival prices.`);
  const pricePaise = paise(rival.price);
  if (size.cost === undefined) return {basis: 'MATCHED', rival, size, pricePaise, marginPaise: null, warnings: ['COST_UNKNOWN']};
  const cost = paise(size.cost);
  return {basis: 'MATCHED', rival, size, pricePaise, marginPaise: pricePaise - cost, warnings: warningsFor(cost, pricePaise)};
}

function suggested(item: SupplierItem, size: SupplierSize, points: bigint[], previous: PricedSize | undefined): PricedSize {
  if (size.cost === undefined) throw new Error(`${item.slug} ${size.label}: needs a cost, or a rival listing to follow.`);
  const cost = paise(size.cost);
  const share = (cost * 100n + (99n - SUGGEST_MARGIN_PERCENT)) / (100n - SUGGEST_MARGIN_PERCENT);
  const ladder = points.length > 0, step = ladder ? STEP : FINE_STEP;
  const least = !ladder && share < cost + MIN_MARGIN ? cost + MIN_MARGIN : share;
  const costsMore = previous?.size.cost !== undefined && size.cost > previous.size.cost;
  const fits = (p: bigint) => p >= least && (!previous || p > previous.pricePaise || (!costsMore && p === previous.pricePaise));
  const point = points.find(fits);
  const next = ((least + step - 1n) / step) * step - 100n;
  const rounded = !ladder && next < least ? next + step : next;
  const pricePaise = fits(rounded) && (!point || point - rounded > LARGEST_JUMP) ? rounded : point;
  if (!pricePaise) throw new Error(`${item.slug} ${size.label}: no selling price fits the cost.`);
  return {basis: 'SUGGESTED', size, pricePaise, marginPaise: pricePaise - cost, warnings: warningsFor(cost, pricePaise).filter((w) => w === 'LOW_MARGIN')};
}
