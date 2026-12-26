import {GUIDES} from './guidance.js';
import type {Family} from './pricing.js';

/**
 * The product families plus the made-to-order wristwatch line (Section 02). Category-required attributes are
 * checked by the publish gate; filterable ones drive facets. Taxonomy itself (categories, options) is data in MySQL;
 * these definitions describe what a family must record about each item. Codes are globally unique (shared concepts
 * such as origin are prefixed by family) because filters use them as query keys (attr_<code>).
 */
/** LIST holds several of its options at once, written "One, Two" (so an option never contains a comma). */
export const ATTRIBUTE_TYPES = ['INT', 'DECIMAL', 'TEXT', 'ENUM', 'LIST', 'BOOL'] as const;
export type AttributeDef = {code: string; label: string; type: (typeof ATTRIBUTE_TYPES)[number]; unit?: string; required: boolean; filterable: boolean; options?: string[]; min?: number; max?: number};

/** Shown to customers when the supplier has not told us a detail, so a gap is stated instead of hidden or guessed. */
export const NOT_STATED = 'Not stated by supplier';

/** What a piece is traditionally linked with. The same three details exist in every family, so shoppers can filter all of them at once. */
export const SHARED_ATTRIBUTES: AttributeDef[] = GUIDES.map((g) => ({code: g.code, label: {purpose: 'Purpose', rashi: 'Rashi', mulank: 'Mulank (birth number)'}[g.code], type: 'LIST', required: false, filterable: true, options: [...g.values]}));

/**
 * Parts of the crystals family with their own place in the shop. Each is a category below "crystals": it records the same
 * details, and a piece belongs to the part that lists its form. Bracelets stay in "crystals" itself.
 */
export const SECTIONS = [
  {slug: 'vaastu-and-home', title: 'Vaastu and home', forms: ['Pyramid', 'Tree', 'Bowl', 'Selenite plate', 'Elephant', 'Ganesha', 'Angel', 'Hanging', 'Lamp', 'Décor']},
  {slug: 'crystal-jewellery', title: 'Crystal jewellery', forms: ['Pendant', 'Ring', 'Necklace', 'Key chain']},
  {slug: 'stones-and-towers', title: 'Stones and towers', forms: ['Tower', 'Sphere', 'Palm stone', 'Tumble', 'Cluster', 'Raw', 'Chips']},
] as const;
const NATURAL_STATUS = ['Natural', 'Dyed', 'Coated', 'Stabilised', 'Synthetic', 'Reconstituted', NOT_STATED];

export const FAMILIES: {family: Family; slug: string; title: string; productType: 'PRODUCT' | 'CUSTOM_REQUEST'; attributes: AttributeDef[]}[] = [
  {family: 'RUDRAKSHA', slug: 'rudraksha', title: 'Rudraksha', productType: 'PRODUCT', attributes: [
    {code: 'mukhi_count', label: 'Mukhi', type: 'INT', required: true, filterable: true, min: 1, max: 27},
    {code: 'rudraksha_origin', label: 'Origin', type: 'ENUM', required: true, filterable: true, options: ['Nepal', 'Java (Indonesia)', 'India', NOT_STATED]},
    {code: 'bead_type', label: 'Form', type: 'ENUM', required: true, filterable: true, options: ['Single bead', 'Bracelet', 'Mala', 'Kavach', 'Combination', 'Collector piece']},
    {code: 'bead_diameter_mm', label: 'Bead size', type: 'DECIMAL', unit: 'mm', required: false, filterable: true},
    {code: 'certification_status', label: 'Certification', type: 'ENUM', required: true, filterable: true, options: ['None', 'Pending', 'Certified']},
    {code: 'stringing', label: 'Stringing', type: 'TEXT', required: false, filterable: false},
  ]},
  {family: 'GEMSTONE', slug: 'gemstones', title: 'Gemstones', productType: 'PRODUCT', attributes: [
    {code: 'gemstone_mineral', label: 'Mineral', type: 'TEXT', required: true, filterable: true},
    {code: 'variety', label: 'Variety', type: 'TEXT', required: true, filterable: true},
    {code: 'carat_weight', label: 'Weight (carat)', type: 'DECIMAL', unit: 'ct', required: true, filterable: true},
    {code: 'ratti_weight', label: 'Weight (ratti)', type: 'DECIMAL', unit: 'ratti', required: false, filterable: true},
    {code: 'shape', label: 'Shape', type: 'TEXT', required: true, filterable: true},
    {code: 'treatment', label: 'Treatment', type: 'ENUM', required: true, filterable: true, options: ['Untreated', 'Heated', 'Oiled', 'Other (disclosed)', 'Lab-created']},
    {code: 'gemstone_origin', label: 'Origin', type: 'TEXT', required: true, filterable: true},
    {code: 'color', label: 'Colour', type: 'TEXT', required: false, filterable: true},
  ]},
  {family: 'CRYSTAL', slug: 'crystals', title: 'Crystals', productType: 'PRODUCT', attributes: [
    {code: 'crystal_mineral', label: 'Crystal', type: 'TEXT', required: true, filterable: true},
    {code: 'product_form', label: 'Form', type: 'ENUM', required: true, filterable: true, options: ['Bracelet', ...SECTIONS.flatMap((s) => s.forms)]},
    {code: 'bead_size_mm', label: 'Bead size', type: 'DECIMAL', unit: 'mm', required: false, filterable: true},
    {code: 'dimensions', label: 'Dimensions', type: 'TEXT', required: false, filterable: false},
    {code: 'crystal_finish', label: 'Finish', type: 'TEXT', required: false, filterable: true},
    {code: 'natural_status', label: 'Natural / treated', type: 'ENUM', required: true, filterable: true, options: NATURAL_STATUS},
  ]},
  {family: 'YANTRA', slug: 'yantras', title: 'Yantras', productType: 'PRODUCT', attributes: [
    {code: 'yantra_name', label: 'Yantra', type: 'TEXT', required: true, filterable: true},
    {code: 'material', label: 'Material', type: 'ENUM', required: true, filterable: true, options: ['Silver', 'Copper', 'Brass', 'Silver-plated', 'Gold-plated', 'Panchdhatu', 'Stone', 'Paper / print', NOT_STATED]},
    {code: 'width_mm', label: 'Width', type: 'DECIMAL', unit: 'mm', required: false, filterable: true},
    {code: 'height_mm', label: 'Height', type: 'DECIMAL', unit: 'mm', required: false, filterable: true},
    {code: 'yantra_finish', label: 'Finish / frame', type: 'TEXT', required: false, filterable: true},
    {code: 'placement_guidance', label: 'Traditional placement', type: 'TEXT', required: false, filterable: false},
  ]},
  {family: 'MALA', slug: 'malas', title: 'Malas', productType: 'PRODUCT', attributes: [
    {code: 'mala_material', label: 'Material', type: 'ENUM', required: true, filterable: true, options: ['Crystal', 'Tulsi', 'Red sandalwood', 'White sandalwood', 'Black sandalwood', 'Sandalwood']},
    {code: 'mala_stone', label: 'Stone', type: 'TEXT', required: false, filterable: true},
    {code: 'mala_natural_status', label: 'Natural / treated', type: 'ENUM', required: false, filterable: true, options: NATURAL_STATUS},
  ]},
  {family: 'HOME', slug: 'sprays-and-sage', title: 'Sprays, sage and camphor', productType: 'PRODUCT', attributes: [
    {code: 'home_item', label: 'Type', type: 'ENUM', required: true, filterable: true, options: ['Crystal spray', 'Sage', 'Camphor', 'Camphor burner']},
    {code: 'crystals_inside', label: 'Crystals inside', type: 'TEXT', required: false, filterable: false},
    {code: 'pack_size', label: 'Size', type: 'TEXT', required: false, filterable: false},
  ]},
  {family: 'WATCH', slug: 'custom-wristwatch', title: 'Numerology wristwatch (made to order)', productType: 'CUSTOM_REQUEST', attributes: []},
];

/** The product family a shop category belongs to; a section belongs to the crystals. */
export const familyOf = (slug: string): Family | undefined => (SECTIONS.some((s) => s.slug === slug) ? 'CRYSTAL' : FAMILIES.find((f) => f.slug === slug)?.family);


export type PublishCheck = {code: string; ok: boolean; message: string};

/** The size of a piece that comes in only one: nothing a customer needs to read. */
export const isOnlySize = (title: string) => title === 'Default' || title === 'One size';
