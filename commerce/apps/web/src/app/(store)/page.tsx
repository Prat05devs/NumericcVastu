import {DELIVERY_TIME, MULANKS, PURPOSES, guidePath} from '@sc/contracts';
import Link from 'next/link';
import {loadCategories, varied} from '@/lib/catalogue';
import {apiGet} from '@/lib/server-api';
import {BirthdayFinder} from '@/components/store/BirthdayFinder';
import {filterPath, formEntries, formPhoto} from '@/components/store/forms';
import {JoinForm} from '@/components/store/JoinForm';
import {stocked} from '@/components/store/nav';
import {familyPhoto, guidePhoto, Scene, SceneFrame, Tile, type SceneName} from '@/components/store/photos';
import {Shelf} from '@/components/store/Shelf';
import {Icon, ProductCard, SHOP, Unavailable, waLink, WhatsAppIcon, type Card} from '@/components/store/ui';

export const revalidate = 60;

const FAMILIES: [string, string, string, string][] = [
  ['Bracelets', 'Beads, cuffs and links, by stone, purpose or Rashi', filterPath('crystals', {product_form: 'Bracelet'}), familyPhoto('bracelets')],
  ['Jewellery', 'Pendants, rings, necklaces and key chains', '/crystal-jewellery', formPhoto('Pendant')],
  ['Rudraksha', '1 to 14 Mukhi, with the origin stated', '/rudraksha', familyPhoto('rudraksha')],
  ['Malas', '108 beads in crystal, tulsi and chandan', '/malas', familyPhoto('malas')],
  ['Stones and towers', 'Towers, balls, palm stones and tumbled stones', '/stones-and-towers', formPhoto('Tower')],
  ['Sprays, sage and camphor', 'For aarti, and to freshen a room', '/sprays-and-sage', familyPhoto('sprays')],
];
const GUIDE_COVERS: SceneName[] = ['rudraksha-mala', 'linen-pouch', 'bracelets'];
const Arrow = () => <Icon name="arrow" />;
const dayInIndia = () => Number(new Intl.DateTimeFormat('en-IN', {day: 'numeric', timeZone: 'Asia/Kolkata'}).format(new Date()));

/** Four different kinds of piece for each birth number, sent with the page so the finder answers at once. */
async function piecesByNumber(): Promise<Record<number, Card[]>> {
  const lists = await Promise.all(MULANKS.map((m) => apiGet<Card[]>(`/products?attr_mulank=${m.number}&limit=16`, {revalidate: 3600})));
  return Object.fromEntries(MULANKS.map((m, i) => [m.number, varied(lists[i]?.data ?? [], 4)]));
}

export default async function Home() {
  const [featured, pieces, articles, categories] = await Promise.all([
    apiGet<Card[]>('/products?limit=32'),
    piecesByNumber(),
    apiGet<{slug: string; title: string; summary: string}[]>('/articles', {tags: ['cms']}),
    loadCategories(),
  ]);
  const inStock = (href: string) => !categories || stocked(categories, href);
  const picks = varied(featured?.data ?? [], 8);
  const forms = formEntries('vaastu-and-home').filter((f) => inStock(f.href));
  const families = FAMILIES.filter(([, , href]) => inStock(href));
  const moods = PURPOSES.map((p) => ({...p, href: guidePath('purpose', p.label)})).filter((p) => inStock(p.href));
  return (
    <>
      <section className="hero-shelf" aria-labelledby="hero-h">
        <div className="w hs-copy">
          <h1 className="disp" id="hero-h">Crystals for your home, your desk and your wrist</h1>
          <div>
            <p>Pyramids, trees and selenite for Vaastu. Bracelets, rudraksha and malas to wear. Chosen with Adarshh Panndey, and described as they are.</p>
            <div className="row"><Link prefetch={false} className="btn" href={inStock('/vaastu-and-home') ? '/vaastu-and-home' : '/shop'}>Shop Vaastu and home</Link><a className="btn light" href="#finder">Find mine by birthday</a></div>
          </div>
        </div>
        <Shelf shown={inStock} />
      </section>

      <div className="w">
        <ul className="facts-row">
          <li><b>Delivery included</b>Across India, in {DELIVERY_TIME}</li>
          <li><b>Nothing hidden</b>Treated and man-made stones say so</li>
          <li><b>Real help</b>Adarshh’s team answers on WhatsApp</li>
          <li><b>Safe payment</b>UPI, cards and net banking</li>
        </ul>

        {forms.length > 0 && (
          <section className="section forms" aria-labelledby="forms-h">
            <div className="head"><h2 className="disp" id="forms-h">Vaastu pieces for home and office</h2><p>This is where we are different. We work with Vaastu every day, so we can tell you what a piece is for, and which corner it traditionally belongs in.</p></div>
            <ul className="form-list">{forms.map((f) => <li key={f.form}><Link prefetch={false} href={f.href}><b>{f.name}</b><span>{f.note}</span><Tile src={f.photo} /></Link></li>)}</ul>
            <Link prefetch={false} className="lnk" href="/vaastu-and-home">See all Vaastu and home</Link>
          </section>
        )}
      </div>

      {pieces[1]!.length > 0 && <section className="finder" id="finder" aria-labelledby="finder-h"><BirthdayFinder today={dayInIndia()} pieces={pieces} mainSite={SHOP.main} /></section>}

      <div className="w">
        <section className="section" aria-labelledby="fam-h">
          <div className="head"><h2 className="disp" id="fam-h">To wear, to hold, to pray with</h2><Link prefetch={false} className="lnk" href="/shop">See everything</Link></div>
          <div className="fams">{families.map(([name, note, href, photo]) => <Link prefetch={false} key={name} href={href}><Tile src={photo} /><b>{name}</b><span>{note}</span></Link>)}</div>
        </section>

        {moods.length > 0 && (
          <section className="section moods" aria-labelledby="feel-h">
            <h2 className="disp" id="feel-h">What brings you here?</h2>
            <ul>{moods.map((p) => <li key={p.label}><Link prefetch={false} href={p.href}><Tile src={guidePhoto('purpose', p.label)} />{p.mood}</Link></li>)}</ul>
          </section>
        )}

        {featured === null ? <section className="section"><Unavailable /></section> : picks.length > 0 && (
          <section className="section" aria-labelledby="picks-h">
            <div className="head"><h2 className="disp" id="picks-h">Our picks</h2><Link prefetch={false} className="lnk" href="/shop">Shop all</Link></div>
            <div className="grid4">{picks.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        )}
      </div>

      <section className="band" aria-labelledby="band-h">
        <Scene name="rudraksha-mala" />
        <div className="w"><div className="bcopy">
          <h2 className="disp" id="band-h">Rudraksha, for japa and for every day</h2>
          <p>Beads from 1 to 14 Mukhi and malas in several sizes, each with its origin stated.</p>
          <div className="row"><Link prefetch={false} className="btn" href="/rudraksha">Shop rudraksha <Arrow /></Link><Link prefetch={false} className="btn light" href="/malas">See malas</Link></div>
        </div></div>
      </section>

      <div className="w">
        <section className="section watches" aria-labelledby="watch-h">
          <div className="watch-pair"><SceneFrame name="watch-gold" sizes="(max-width: 1020px) 50vw, 28vw" /><SceneFrame name="watch-green-dial" sizes="(max-width: 1020px) 50vw, 28vw" /></div>
          <div>
            <h2 className="disp" id="watch-h">A watch made around your numbers</h2>
            <p>After a personal consultation, Adarshh’s team chooses the dial colour, the metal and the day you first wear it, from your date of birth. Each one is made on request.</p>
            <Link prefetch={false} className="btn" href="/custom-wristwatch">See the watches <Arrow /></Link>
          </div>
        </section>

        <section className="section guided" aria-labelledby="guided-h">
          <div>
            <h2 className="disp" id="guided-h">Still deciding? Ask before you buy</h2>
            <p>Tell us your date of birth and what is on your mind. Adarshh’s team will suggest a piece, and will say so when you don’t need one.</p>
            <div className="row"><a className="btn wa" href={waLink('Namaste, please help me choose a piece from the crystal shop.')} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> Ask on WhatsApp</a><Link prefetch={false} className="btn light" href="/consultation">Write to us</Link></div>
          </div>
          <SceneFrame name="adarshh-choosing" sizes="(max-width: 1020px) 100vw, 55vw" />
        </section>

        {articles?.data.length ? (
          <section className="section" aria-labelledby="journal-h">
            <div className="head"><h2 className="disp" id="journal-h">Before you buy</h2><Link prefetch={false} className="lnk" href="/guides">All guides</Link></div>
            <div className="journal">{articles.data.slice(0, 3).map((g, i) => <Link prefetch={false} key={g.slug} className="post" href={`/guides/${g.slug}`}><span className="pic"><Scene name={GUIDE_COVERS[i % GUIDE_COVERS.length]!} sizes="(max-width: 700px) 100vw, 33vw" /></span><b>{g.title}</b></Link>)}</div>
          </section>
        ) : null}

        <section className="join" aria-labelledby="join-h">
          <div><h2 className="disp" id="join-h">Hear about new pieces first</h2><p>New arrivals, festival offers and Adarshh’s guides, about twice a month. Leave any time.</p></div>
          <JoinForm />
        </section>
      </div>
    </>
  );
}
