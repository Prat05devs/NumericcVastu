import {GUIDES, guideValue} from '@sc/contracts';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Listing, type Search} from '@/components/store/Listing';
import {guideEntries, guideEntry} from '@/components/store/guides';
import {loadCategories} from '@/lib/catalogue';

type Props = {params: Promise<{code: string; value: string}>; searchParams: Promise<Search>};
async function entryOf(params: Props['params']) {
  const {code, value: slug} = await params;
  const guide = GUIDES.find((g) => g.code === code);
  const value = guideValue(code, slug);
  return guide && value ? guideEntry(guide.code, value) : null;
}
/** A purpose page is named after the purpose; its mood sits above the heading. */
const heading = (e: NonNullable<Awaited<ReturnType<typeof entryOf>>>) => (e.code === 'purpose' ? {title: e.note, eyebrow: e.title} : {title: e.title, eyebrow: e.note});

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const e = await entryOf(params);
  if (!e) return {};
  const {title} = heading(e);
  return {title: `Crystals and rudraksha for ${title}`, description: `Bracelets, Vaastu pieces, rudraksha and malas traditionally linked with ${title}. ${e.line}`.slice(0, 160), alternates: {canonical: e.href}, openGraph: {images: [e.photo]}};
}

export default async function ShopByValue({params, searchParams}: Props) {
  const e = await entryOf(params);
  if (!e) notFound();
  const entries = guideEntries(e.code, await loadCategories());
  return <Listing search={await searchParams} basePath={e.href} {...heading(e)} intro={e.line} fixed={{code: e.code, value: e.value.toLowerCase()}} chips={entries.map((x) => ({label: heading(x).title, href: x.href, on: x.value === e.value}))} />;
}
