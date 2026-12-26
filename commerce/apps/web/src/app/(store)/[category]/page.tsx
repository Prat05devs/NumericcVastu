import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Listing, type Search} from '@/components/store/Listing';
import type {SceneName} from '@/components/store/photos';

const FAMILIES: Record<string, {title: string; description: string; intro: string; scene?: SceneName}> = {
  'vaastu-and-home': {title: 'Vaastu and home', description: 'Crystal pyramids, trees, bowls, selenite plates, elephants, Ganesha, yantras, hangings and lamps for Vaastu at home and at work.', intro: 'Pyramids, trees, bowls, selenite plates and more for your home, shop or office. Not sure where a piece should go? Ask Adarshh’s team before you buy.'},
  'crystal-jewellery': {title: 'Crystal jewellery', description: 'Pendants, rings, necklaces and key chains in natural stone, with treated and man-made stones named as such.', intro: 'Pendants, rings, necklaces and key chains. Delivery is included in every price.'},
  'stones-and-towers': {title: 'Stones and towers', description: 'Crystal towers, balls, palm stones, tumbled stones, chips, geodes and raw stones.', intro: 'Towers, balls, palm stones and raw pieces. Tumbled stones and chips are sold by weight: ask for the price on WhatsApp.'},
  rudraksha: {title: 'Rudraksha', description: 'Rudraksha beads, malas and bracelets by mukhi, origin and size, with certification status disclosed for every piece.', intro: 'Beads, malas and bracelets by mukhi, origin and size. Delivery is included in every price.', scene: 'rudraksha-mala'},
  gemstones: {title: 'Gemstones', description: 'Gemstones with weight, shape, treatment and origin disclosed, and lab reports where available.', intro: 'Each stone lists its weight, origin and treatment. Delivery is included in every price.'},
  crystals: {title: 'Crystals', description: 'Crystal bracelets, jewellery, towers, pyramids, trees and décor, with natural, dyed or man-made status stated.', intro: 'Everything in crystal: bracelets, jewellery, stones, and Vaastu pieces for the home. Treated and man-made stones are always named as such.'},
  malas: {title: 'Malas', description: 'Crystal, tulsi and sandalwood (chandan) malas of 108 beads for japa and daily wear, in more than seventy stones.', intro: 'Malas of 108 beads in crystal, tulsi and chandan, for japa and daily wear. Delivery is included in every price.', scene: 'rudraksha-mala'},
  'sprays-and-sage': {title: 'Sprays, sage and camphor', description: 'Room sprays with crystals in the bottle, hand-tied sage, Bhimseni camphor and a camphor diffuser.', intro: 'Room sprays with crystals in the bottle, sage to burn at home, and camphor for aarti.'},
  yantras: {title: 'Yantras', description: 'Surya, Budh, Gayatri and Saraswati yantra lockets in silver, the Shri Yantra plate, and Kuber, Navgraha and Vyapar Vridhi yantras engraved on stone.', intro: 'Silver lockets to wear, and engraved plates for the temple, the cash box or the office.'},
};

export async function generateMetadata({params}: {params: Promise<{category: string}>}): Promise<Metadata> {
  const {category} = await params;
  const f = FAMILIES[category];
  return f ? {title: f.title, description: f.description, alternates: {canonical: `/${category}`}} : {};
}

export default async function CategoryPage({params, searchParams}: {params: Promise<{category: string}>; searchParams: Promise<Search>}) {
  const {category} = await params;
  const family = FAMILIES[category];
  if (!family) notFound();
  const search = await searchParams;
  const bracelets = category === 'crystals' && String(search['attr_product_form'] ?? '').toLowerCase() === 'bracelet';
  return <Listing category={category} search={search} basePath={`/${category}`} scene={bracelets ? 'bracelets' : family.scene} title={bracelets ? 'Bracelets' : family.title} intro={bracelets ? 'Stone beads, tumbled beads, Rashi cuffs and link bracelets. Choose by purpose, stone, Rashi or Mulank.' : family.intro} />;
}
