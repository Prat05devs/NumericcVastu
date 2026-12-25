import {guideSlug, type GuideCode} from '@sc/contracts';

/**
 * The shop's own pictures, in public/shop. Banners use a wide scene (saved small and at full width); every way to
 * shop has a photo of a piece we sell. Photos of the products themselves come from the catalogue.
 */
export type SceneName = 'bracelets' | 'rudraksha-mala' | 'linen-pouch' | 'adarshh-choosing' | 'adarshh-portrait' | 'adarshh-consultation' | 'adarshh-fitting' | 'watch-gold' | 'watch-two-tone' | 'watch-steel' | 'watch-silver-dial' | 'watch-green-dial';
const SCENES: Record<SceneName, {alt: string; width: number; height: number; note?: string; sizes?: [number, number]}> = {
  bracelets: {alt: 'Three gemstone bracelets on a stone slab in warm sunlight', width: 1600, height: 900},
  'rudraksha-mala': {alt: 'Rudraksha mala beside a lit brass diya', width: 1600, height: 900},
  'linen-pouch': {alt: 'Gemstone bracelet resting on a linen pouch', width: 1122, height: 631},
  'adarshh-choosing': {alt: 'Adarshh Panndey choosing a bracelet at a desk', width: 1600, height: 900},
  'adarshh-portrait': {alt: 'Adarshh Panndey holding a bracelet', width: 1600, height: 900},
  'adarshh-consultation': {alt: 'Illustration: Adarshh Panndey in a consultation', width: 1600, height: 900, note: 'Illustration'},
  'adarshh-fitting': {alt: 'Illustration: Adarshh Panndey fitting a bracelet', width: 1600, height: 900, note: 'Illustration'},
  'watch-gold': {alt: 'Three gold-tone watches in a wooden box, with champagne, green and silver dials', width: 1080, height: 1440, sizes: [600, 1080]},
  'watch-two-tone': {alt: 'Two silver and gold watches in a wooden box, with silver and champagne dials', width: 1080, height: 1440, sizes: [600, 1080]},
  'watch-steel': {alt: 'Two steel watches with a gold rim, with silver and champagne dials', width: 1080, height: 1440, sizes: [600, 1080]},
  'watch-green-dial': {alt: 'A silver and gold watch with Roman numerals on a deep green dial', width: 860, height: 1146, sizes: [600, 1080]},
  'watch-silver-dial': {alt: 'A silver and gold watch with Roman numerals on a silver dial', width: 853, height: 1137, sizes: [600, 1080]},
};

export function Scene({name, sizes = '100vw', eager = false}: {name: SceneName; sizes?: string; eager?: boolean}) {
  const s = SCENES[name], [small, large] = s.sizes ?? [800, 1600];
  return <img src={`/shop/${name}-${small}.webp`} srcSet={`/shop/${name}-${small}.webp ${small}w, /shop/${name}-${large}.webp ${s.width}w`} sizes={sizes} alt={s.alt} width={s.width} height={s.height} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />;
}

/** A scene in a rounded frame. One that shows an imagined customer says so on the picture. */
export function SceneFrame({name, sizes, eager}: {name: SceneName; sizes?: string; eager?: boolean}) {
  const {note} = SCENES[name];
  return <figure className="pic frame"><Scene name={name} sizes={sizes} eager={eager} />{note && <figcaption>{note}</figcaption>}</figure>;
}

export const guidePhoto = (code: GuideCode, value: string) => `/shop/${code}/${guideSlug(value)}.webp`;
export const familyPhoto = (name: 'bracelets' | 'rudraksha' | 'malas' | 'rashi' | 'mulank' | 'sprays') => `/shop/family/${name}.webp`;
/** A tile photo whose meaning is already in the text beside it. */
export function Tile({src, className = 'pic'}: {src: string; className?: string}) {
  return <span className={className}><img src={src} alt="" width={480} height={480} loading="lazy" decoding="async" /></span>;
}
