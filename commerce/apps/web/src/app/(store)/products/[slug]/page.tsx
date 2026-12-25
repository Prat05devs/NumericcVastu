import {DELIVERY_TIME, GUIDES, PURPOSES, deliveryWindow, familyOf, guidePath, type Family} from '@sc/contracts';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {apiGet} from '@/lib/server-api';
import {date} from '@/lib/format';
import {Gallery} from '@/components/store/Gallery';
import {ProductBuy} from '@/components/store/ProductBuy';
import {CopyCode, type Offer} from '@/components/store/Ticker';
import {WishButton} from '@/components/store/Wishlist';
import {Icon, ProductCard, cleanTitle, waLink, WhatsAppIcon, type Card} from '@/components/store/ui';

type Attr = Record<string, {label: string; value: string | null; unit: string | null}>;
type Product = {
  id: string; slug: string; title: string; productType: string; shortDescription: string; body: string; isDemo: boolean; returnEligible: boolean | null;
  seo: {title: string; description: string}; category: {slug: string; title: string}; attributes: Attr;
  media: {url: string; alt: string; width: number | null; height: number | null}[];
  variants: {id: string; sku: string; title: string; options?: Record<string, string>; pricePaise: string; compareAtPaise: string | null; available: boolean; uniqueSpecimen: boolean; attributes: Attr; certificates: {issuer: string; reportNo: string; reportType: string; issuedOn: string | null; isDemo: boolean}[]}[];
  reviews: {id: string; rating: number; body: string; authorName: string; createdAt: string; verifiedPurchase: boolean}[];
};
/** Care advice by product family. */
const CARE: Partial<Record<Family, string>> = {
  RUDRAKSHA: 'Keep it dry and away from soap and perfume. Wipe with a soft cloth; a drop of natural oil now and then keeps the bead from drying out.',
  GEMSTONE: 'Store it in its pouch, apart from other stones. Clean with lukewarm water and a soft brush; avoid harsh chemicals and ultrasonic cleaners.',
  CRYSTAL: 'Dust with a soft dry cloth. Keep softer or dyed crystals out of strong sunlight and water. Re-string bracelets if the elastic loosens.',
  MALA: 'Keep it dry and away from perfume and oil. Wipe the beads with a soft dry cloth and store the mala in a pouch.',
  HOME: 'Store upright in a cool, dry place, away from sunlight and flames, and out of reach of children.',
  YANTRA: 'Wipe with a soft, dry cloth and keep it away from perfume. Silver, copper and brass darken naturally with time; a polishing cloth brings back the shine.',
};
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
/** What the piece is traditionally linked with: each answer opens every other piece that shares it. */
const linkedWith = (a: Attr) => GUIDES.flatMap((g) => (a[g.code]?.value ?? '').split(', ').filter(Boolean).map((value) => ({code: g.code, value, label: g.code === 'mulank' ? `Mulank ${value}` : value, href: guidePath(g.code, value)})));
const day = (d: Date) => new Intl.DateTimeFormat('en-IN', {day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata'}).format(d);
/** A paragraph that opens with its own question ("Where to keep it: …", "How to wear it: …") becomes a fold with that name. */
const LABELLED = /^((?:Where|How) [a-z ]{3,28}): ([\s\S]+)$/;
const load = async (slug: string) => apiGet<Product>(`/products/${slug}`, {revalidate: 60});

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const p = (await load((await params).slug))?.data;
  if (!p) return {};
  return {title: p.seo.title, description: p.seo.description, alternates: {canonical: `/products/${p.slug}`}, robots: p.isDemo ? {index: false} : undefined, openGraph: {title: p.seo.title, description: p.seo.description, url: `/products/${p.slug}`, images: p.media[0] ? [{url: p.media[0].url, width: p.media[0].width ?? 800, height: p.media[0].height ?? 800, alt: p.media[0].alt}] : []}};
}

export default async function ProductPage({params}: {params: Promise<{slug: string}>}) {
  const p = (await load((await params).slug))?.data;
  if (!p) notFound();
  const links = linkedWith(p.attributes);
  const purpose = PURPOSES.find((x) => x.label === links[0]?.value);
  const alike = purpose ? `attr_purpose=${encodeURIComponent(purpose.label.toLowerCase())}` : `category=${p.category.slug}`;
  const [offersRes, relatedRes] = await Promise.all([apiGet<Offer[]>('/offers', {revalidate: 60, tags: ['catalogue', 'campaign']}), apiGet<Card[]>(`/products?${alike}&limit=5`, {revalidate: 120})]);
  const byEnquiry = p.productType === 'ENQUIRY';
  const family = familyOf(p.category.slug);
  const care = family && CARE[family];
  const offers = (byEnquiry ? [] : offersRes?.data ?? []).filter((o) => !o.families?.length || (family && o.families.includes(family)));
  const related = (relatedRes?.data ?? []).filter((r) => r.slug !== p.slug).slice(0, 4);
  const title = cleanTitle(p.title);
  const facts = Object.entries(p.attributes).filter(([code, a]) => a.value && !GUIDES.some((g) => g.code === code)).map(([, a]) => a).slice(0, 6);
  const optionKey = Object.keys(p.variants[0]?.options ?? {})[0];
  const optionLabel = optionKey ? optionKey.charAt(0).toUpperCase() + optionKey.slice(1).replace(/_/g, ' ') : 'Option';
  const paragraphs = p.body.split(/\n{2,}/).filter(Boolean);
  const folds = paragraphs.flatMap((x) => { const m = LABELLED.exec(x); return m ? [{label: m[1]!, text: m[2]!}] : []; });
  const about = paragraphs.filter((x) => !LABELLED.test(x));
  const ask = (text: string) => waLink(`${text}\n${SITE}/products/${p.slug}`);
  const arrives = deliveryWindow(new Date());
  const hasLab = p.variants.some((v) => v.certificates.length);
  const prices = p.variants.map((v) => BigInt(v.pricePaise));
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: title, description: p.seo.description, sku: p.variants[0]?.sku, image: p.media.map((m) => m.url),
    brand: {'@type': 'Brand', name: 'NumericcVaastu Crystal'}, category: p.category.title,
    ...(prices.length > 0 && {offers: {'@type': 'AggregateOffer', priceCurrency: 'INR', lowPrice: (Number(prices.reduce((a, b) => (b < a ? b : a))) / 100).toFixed(2), highPrice: (Number(prices.reduce((a, b) => (b > a ? b : a))) / 100).toFixed(2), offerCount: p.variants.length, availability: p.variants.some((v) => v.available) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'}}),
    ...(p.reviews.length && {aggregateRating: {'@type': 'AggregateRating', ratingValue: (p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length).toFixed(1), reviewCount: p.reviews.length}}),
  };
  return (
    <div className="w">
      {!p.isDemo && <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd).replace(/</g, '\\u003c')}} />}
      <div className="crumbs"><Link prefetch={false} href="/">Home</Link> / <Link prefetch={false} href={`/${p.category.slug}`}>{p.category.title}</Link> / <b>{title}</b></div>
      {p.isDemo && <p className="note warn" style={{marginBottom: 16}}>Demo listing: it exists only to test the shop and is not for sale.</p>}
      <div className="pdp">
        <div style={{position: 'relative'}}>
          <Gallery media={p.media} title={title} />
          <WishButton item={{slug: p.slug, title, pricePaise: p.variants[0]?.pricePaise ?? null, image: p.media[0]?.url ?? null, category: p.category.slug, subtitle: p.category.title}} className="heart" />
        </div>
        <div className="buy">
          <div><Link prefetch={false} className="eyebrow" href={`/${p.category.slug}`}>{p.category.title}</Link><h1 className="disp">{title}</h1>{p.shortDescription && !p.isDemo && <p className="meta-line">{p.shortDescription}</p>}</div>
          {p.productType === 'CUSTOM_REQUEST'
            ? <Link prefetch={false} className="btn" href="/custom-wristwatch">Request a quotation</Link>
            : byEnquiry
            ? <div className="ask"><span className="price big">Price on WhatsApp</span><p>Send us the message below. We reply with today’s price and how to order.</p><div className="ctas"><a className="btn wa" href={ask(`Namaste, what is the price of the ${title}?`)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask for the price</a></div></div>
            : <ProductBuy variants={p.variants.map((v) => ({id: v.id, title: v.title, pricePaise: v.pricePaise, compareAtPaise: v.compareAtPaise, available: v.available, uniqueSpecimen: v.uniqueSpecimen}))} title={title} image={p.media[0]?.url ?? null} optionLabel={optionLabel} />}
          {!byEnquiry && <ul className="promises">
            <li><Icon name="truck" /><span>Order today and it arrives between <b>{day(arrives.from)}</b> and <b>{day(arrives.to)}</b>, anywhere in India</span></li>
            <li><Icon name="lock" /><span>Pay by UPI, card or net banking through Razorpay</span></li>
            <li><WhatsAppIcon /><span><a className="lnk" href={ask(`Namaste, does the ${title} suit me?`)} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp</a> if you are not sure it suits you</span></li>
          </ul>}
          {offers.length > 0 && (
            <div className="offers">
              {offers.slice(0, 2).map((o) => <div key={o.code} className="offer"><span><b>{o.code}</b> · {o.title}</span><CopyCode code={o.code} big /></div>)}
              <span className="hint">Use the code in your cart or at checkout.</span>
            </div>
          )}
          {links.length > 0 && (
            <div className="linked"><h2>Traditionally linked with</h2>
              <div className="row">{links.map((l) => <Link prefetch={false} key={l.href} className="pill" href={l.href}>{l.label}</Link>)}</div>
              {purpose && <p>“{purpose.affirmation}”</p>}
              <Link prefetch={false} className="lnk" href="/#finder">See what suits your birthday</Link>
            </div>
          )}
          <div className="acc">
            <details open><summary>About this piece</summary>{about.map((para) => <p key={para}>{para}</p>)}</details>
            {folds.map((f) => <details key={f.label}><summary>{f.label}</summary><p>{f.text}</p></details>)}
            {facts.length > 0 && <details><summary>Size and material</summary><div className="facts">{facts.map((a) => <div key={a.label}><span>{a.label}</span>{a.value}{a.unit ? ` ${a.unit}` : ''}</div>)}</div></details>}
            {!byEnquiry && <details><summary>Delivery and returns</summary><p>Delivery is included and takes {DELIVERY_TIME}. We email you the courier’s name and your tracking ID when it leaves{hasLab ? '. The printed lab report comes in the box' : ''}. {p.returnEligible ? 'You can return this piece under our returns policy.' : 'You can return this piece if it arrives damaged or is not as described.'} <Link prefetch={false} className="lnk" href="/policies/returns-policy">Returns policy</Link></p></details>}
            {care && <details><summary>Care</summary><p>{care}</p></details>}
          </div>
        </div>
      </div>

      {p.reviews.length > 0 && (
        <section className="section" aria-labelledby="rv-h">
          <h2 className="disp" id="rv-h">Reviews</h2>
          <div className="grid3">{p.reviews.map((r) => (
            <article key={r.id} className="card review"><span className="stars" aria-label={`${r.rating} out of 5`}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span><p>{r.body}</p><span className="hint">{r.authorName}{r.verifiedPurchase ? ' · verified buyer' : ''} · {date(r.createdAt)}</span></article>
          ))}</div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section" aria-labelledby="rel-h">
          <h2 className="disp" id="rel-h">{purpose ? `More for ${purpose.label.toLowerCase()}` : 'You may also like'}</h2>
          <div className="grid4">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </div>
  );
}
