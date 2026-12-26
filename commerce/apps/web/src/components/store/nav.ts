import {MULANKS, PURPOSES, RASHIS, guidePath, guideValue} from '@sc/contracts';
import type {StoreCategory} from '@/lib/catalogue';
import {filterPath as by, formEntries} from './forms';
import {familyPhoto, guidePhoto} from './photos';

/**
 * Shop navigation: the header row, its mega-menu panels, the phone menu and the footer share this data. `navFor` keeps
 * only what is in stock, so no menu item leads to an empty page and a new kind of product appears by itself.
 */
export type NavLink = {label: string; href: string; note?: string; photo?: string};
export type NavColumn = {title: string; links: NavLink[]; grid?: boolean};
export type NavItem = {
  label: string; href: string; note: string; all: string;
  columns?: NavColumn[];
  feature?: {title: string; text: string; href: string; cta: string; photo: string};
};

const q = (s: string) => `/search?q=${encodeURIComponent(s)}`;
const bracelets = (filters: Record<string, string> = {}) => by('crystals', {product_form: 'Bracelet', ...filters});
const stones = (names: string[], link: (stone: string) => string): NavColumn => ({title: 'By stone', links: names.map((s) => ({label: s, href: link(s)}))});
const forms = (section: Parameters<typeof formEntries>[0]): NavColumn => ({title: 'By piece', grid: true, links: formEntries(section).map((f) => ({label: f.name, note: f.note, href: f.href, photo: f.photo}))});

const NAV: NavItem[] = [
  {
    label: 'Vaastu & home', href: '/vaastu-and-home', note: 'Pyramids, trees, bowls and more', all: 'Shop all Vaastu and home',
    columns: [
      forms('vaastu-and-home'),
      {title: 'Sprays, sage and camphor', links: ['Crystal spray', 'Sage', 'Camphor', 'Camphor burner'].map((item) => ({label: item === 'Crystal spray' ? 'Crystal sprays' : item, href: by('sprays-and-sage', {home_item: item})}))},
    ],
    feature: {title: 'Which corner is it for?', text: 'Ask Adarshh’s team which piece suits which part of your home or office.', href: '/consultation', cta: 'Ask for guidance', photo: familyPhoto('sprays')},
  },
  {
    label: 'Bracelets', href: bracelets(), note: 'By purpose, stone and style', all: 'Shop all bracelets',
    columns: [
      {title: 'By purpose', links: PURPOSES.map((p) => ({label: p.label, href: bracelets({purpose: p.label})}))},
      stones(['Rose Quartz', 'Amethyst', 'Citrine', 'Tiger Eye', 'Lapis Lazuli', 'Black Tourmaline', 'Green Aventurine', 'Pyrite', 'Clear Quartz', 'Labradorite'], (s) => bracelets({crystal_mineral: s})),
      {title: 'By style', links: [
        {label: 'Rashi cuffs', href: q('Rashi Cuff')},
        {label: 'Zodiac bracelets', href: q('Zodiac')},
        {label: 'Mulank bracelets', href: q('Ruling Number')},
        {label: 'Tumbled beads', href: q('Tumbled Bracelet')},
        {label: 'Link bracelets', href: q('Link Bracelet')},
        {label: 'Rudraksha with stones', href: q('Rudraksha and')},
      ]},
    ],
    feature: {title: 'Find it by your birthday', text: 'Tap the day you were born and see the pieces traditionally linked with it.', href: '/#finder', cta: 'Find mine', photo: familyPhoto('bracelets')},
  },
  {
    label: 'Rudraksha', href: '/rudraksha', note: '1 to 14 Mukhi', all: 'Shop all rudraksha',
    columns: [
      {title: 'By mukhi', grid: true, links: Array.from({length: 14}, (_, i) => ({label: `${i + 1} Mukhi`, href: by('rudraksha', {mukhi_count: String(i + 1)})}))},
      {title: 'Special and malas', links: [
        {label: 'Ganesh Rudraksha', href: q('Ganesh Rudraksha')},
        {label: 'Gauri Shankar', href: q('Gauri Shankar')},
        {label: 'Rudraksha malas', href: by('rudraksha', {bead_type: 'Mala'})},
        {label: 'Nepal beads', href: by('rudraksha', {rudraksha_origin: 'Nepal'})},
        {label: 'Indonesian beads', href: by('rudraksha', {rudraksha_origin: 'Java (Indonesia)'})},
      ]},
    ],
    feature: {title: 'Start with your Mulank', text: 'Each birth number is traditionally linked with one mukhi.', href: '/shop-by/mulank', cta: 'See all nine', photo: familyPhoto('rudraksha')},
  },
  {
    label: 'Malas', href: '/malas', note: 'Crystal, rudraksha, tulsi and chandan', all: 'Shop all malas',
    columns: [
      {title: 'By material', links: [
        {label: 'Crystal', href: by('malas', {mala_material: 'Crystal'})},
        {label: 'Rudraksha', href: by('rudraksha', {bead_type: 'Mala'})},
        {label: 'Tulsi', href: by('malas', {mala_material: 'Tulsi'})},
        {label: 'Red chandan', href: by('malas', {mala_material: 'Red sandalwood'})},
        {label: 'White chandan', href: by('malas', {mala_material: 'White sandalwood'})},
        {label: 'Black chandan', href: by('malas', {mala_material: 'Black sandalwood'})},
      ]},
      stones(['Amethyst', 'Rose Quartz', 'Clear Quartz', 'Lapis Lazuli', 'Tiger Eye', 'Green Aventurine', 'Citrine', '7 Chakra'], (s) => by('malas', {mala_stone: s})),
    ],
    feature: {title: '108 beads and a guru bead', text: 'For japa, or to wear. Crystal malas come in more than seventy stones.', href: by('malas', {mala_material: 'Crystal'}), cta: 'Shop crystal malas', photo: familyPhoto('malas')},
  },
  {
    label: 'Jewellery', href: '/crystal-jewellery', note: 'Pendants, rings and necklaces', all: 'Shop all jewellery',
    columns: [forms('crystal-jewellery'), stones(['Amethyst', 'Rose Quartz', 'Labradorite', 'Tiger Eye', 'Lapis Lazuli', 'Green Aventurine'], (s) => by('crystal-jewellery', {crystal_mineral: s}))],
  },
  {
    label: 'Stones', href: '/stones-and-towers', note: 'Towers, balls and tumbled stones', all: 'Shop all stones and towers',
    columns: [forms('stones-and-towers'), stones(['Amethyst', 'Rose Quartz', 'Clear Quartz', 'Pyrite', 'Labradorite', 'Tiger Eye', 'Black Tourmaline'], (s) => by('stones-and-towers', {crystal_mineral: s}))],
  },
  {
    label: 'Purpose', href: '/shop-by/purpose', note: 'By mood and affirmation', all: 'See every purpose',
    columns: [{title: 'What do you need today?', grid: true, links: PURPOSES.map((p) => ({label: p.label, note: p.mood, href: guidePath('purpose', p.label), photo: guidePhoto('purpose', p.label)}))}],
    feature: {title: 'Tell us what is on your mind', text: 'Adarshh’s team can suggest a piece for your situation.', href: '/consultation', cta: 'Ask for guidance', photo: guidePhoto('purpose', 'Prayer and intuition')},
  },
  {
    label: 'Rashi', href: '/shop-by/rashi', note: 'Mesh to Meen', all: 'See all twelve signs',
    columns: [{title: 'Choose your Rashi', grid: true, links: RASHIS.map((r) => ({label: r.label, note: `${r.hindi} · ${r.dates}`, href: guidePath('rashi', r.label)}))}],
    feature: {title: 'Rashi cuffs', text: 'Open cuffs set with two stones chosen for each sign.', href: q('Rashi Cuff'), cta: 'See the cuffs', photo: familyPhoto('rashi')},
  },
  {
    label: 'Mulank', href: '/shop-by/mulank', note: 'Your birth number, 1 to 9', all: 'See all nine numbers',
    columns: [{title: 'Choose your Mulank', grid: true, links: MULANKS.map((m) => ({label: `Number ${m.number}`, note: `${m.planet} · ${m.stone}`, href: guidePath('mulank', String(m.number))}))}],
    feature: {title: 'Don’t know your number?', text: 'Tap the day you were born and we work it out.', href: '/#finder', cta: 'Find my number', photo: familyPhoto('mulank')},
  },
  {
    label: 'Gemstones', href: '/gemstones', note: 'Weight, origin, treatment', all: 'Shop all gemstones',
    columns: [{title: 'By treatment', links: ['Untreated', 'Heated'].map((t) => ({label: t, href: by('gemstones', {treatment: t})}))}],
  },
  {
    label: 'Yantras', href: '/yantras', note: 'Silver lockets and engraved stone', all: 'Shop all yantras',
    columns: [{title: 'By material', links: ['Silver', 'Stone', 'Copper', 'Brass', 'Panchdhatu', 'Gold-plated', 'Silver-plated'].map((m) => ({label: m, href: by('yantras', {material: m})}))}],
  },
  {label: 'Watches', href: '/custom-wristwatch', note: 'Made to order around your numbers', all: 'Request a watch'},
];

/** Is there anything behind this link? Links that are not a category or a shop-by page always count as yes. */
export function stocked(categories: StoreCategory[], href: string): boolean {
  const url = new URL(href, 'http://shop');
  const has = (c: StoreCategory, code: string, value: string) => c.filters.some((f) => f.code === code && f.options.some((o) => o.value === value.toLowerCase()));
  const [, first, code, slug] = url.pathname.split('/');
  if (first === 'shop-by' && code && slug) { const value = guideValue(code, slug); return Boolean(value && categories.some((c) => has(c, code, value))); }
  const category = categories.find((c) => `/${c.slug}` === url.pathname);
  if (!category || url.pathname === '/custom-wristwatch') return true;
  return category.products > 0 && [...url.searchParams].every(([k, v]) => !k.startsWith('attr_') || has(category, k.slice(5), v));
}

/** The menu for what is in the shop now. When the catalogue cannot be read, everything is shown. */
export function navFor(categories: StoreCategory[] | null): NavItem[] {
  if (!categories) return NAV;
  return NAV.flatMap((item) => {
    if (!stocked(categories, item.href)) return [];
    if (!item.columns) return [item];
    const columns = item.columns.map((c) => ({...c, links: c.links.filter((l) => stocked(categories, l.href))})).filter((c) => c.links.length);
    return columns.length ? [{...item, columns}] : [];
  });
}
