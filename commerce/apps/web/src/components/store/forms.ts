import {SECTIONS, guideSlug} from '@sc/contracts';

/** What each form is called on the shelf, and one line about it. Which section it belongs to comes from the contracts. */
const FORMS: Record<string, {name: string; note: string}> = {
  Pyramid: {name: 'Pyramids', note: 'Stone, resin and copper coil'},
  Tree: {name: 'Crystal trees', note: 'Real chips on golden wire'},
  Bowl: {name: 'Bowls', note: 'Cut from one piece of stone'},
  'Selenite plate': {name: 'Selenite plates', note: 'To rest your stones on overnight'},
  Elephant: {name: 'Elephants', note: 'Trunk raised, for the entrance'},
  Ganesha: {name: 'Ganesha', note: 'Carved in nine stones'},
  Angel: {name: 'Angels', note: 'Two inches tall, in many stones'},
  Hanging: {name: 'Hangings', note: 'For a door, a window or the car'},
  Lamp: {name: 'Lamps', note: 'Selenite and rock salt'},
  Décor: {name: 'Gifts and décor', note: 'Laughing Buddha, lotus, wish boxes'},
  Pendant: {name: 'Pendants', note: 'Hearts, drops and points'},
  Ring: {name: 'Rings', note: 'Adjustable, one stone each'},
  Necklace: {name: 'Necklaces', note: 'Round 8 mm beads'},
  'Key chain': {name: 'Key chains', note: 'A stone for every day'},
  Tower: {name: 'Towers', note: 'Three inches, six sides'},
  Sphere: {name: 'Crystal balls', note: 'Polished, priced by weight'},
  'Palm stone': {name: 'Palm stones', note: 'Smooth, to hold'},
  Tumble: {name: 'Tumbled stones', note: 'Polished, by weight'},
  Cluster: {name: 'Geodes', note: 'As they grew'},
  Raw: {name: 'Raw stones', note: 'Uncut pyrite and desert rose'},
  Chips: {name: 'Chips', note: 'For bowls, plants and Vaastu work'},
};
export type FormEntry = {form: string; name: string; note: string; href: string; photo: string};

/** A category page with filters already chosen. */
export const filterPath = (category: string, filters: Record<string, string>) => `/${category}?${Object.entries(filters).map(([k, v]) => `attr_${k}=${encodeURIComponent(v.toLowerCase())}`).join('&')}`;
/** One photo per form, in public/shop/form; the file name has no accents. */
export const formPhoto = (form: string) => (form === 'Bracelet' ? '/shop/family/bracelets.webp' : `/shop/form/${guideSlug(form.normalize('NFD').replace(/\p{M}/gu, ''))}.webp`);
/** Yantras have their own page; among the Vaastu pieces they stand beside the pyramids. */
const YANTRAS: FormEntry = {form: 'Yantra', name: 'Yantras', note: 'Silver lockets and engraved stone', href: '/yantras', photo: formPhoto('Yantra')};
export const formEntries = (section: (typeof SECTIONS)[number]['slug']): FormEntry[] => {
  const entries: FormEntry[] = SECTIONS.find((s) => s.slug === section)!.forms.map((form) => ({form, ...FORMS[form]!, href: filterPath(section, {product_form: form}), photo: formPhoto(form)}));
  return section === 'vaastu-and-home' ? entries.toSpliced(1, 0, YANTRAS) : entries;
};
