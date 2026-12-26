import {GUIDES, type GuideCode} from '@sc/contracts';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {GuideTiles} from '@/components/store/GuideTiles';
import {SceneFrame, type SceneName} from '@/components/store/photos';
import {guideEntries} from '@/components/store/guides';
import {loadCategories} from '@/lib/catalogue';

type Props = {params: Promise<{code: string}>};
const INTRO: Record<GuideCode, string> = {
  purpose: 'Start with how you feel or what you are working towards, and see the pieces traditionally chosen for it.',
  rashi: 'Choose your sign to see the stones, cuffs and rudraksha traditionally worn for it.',
  mulank: 'Your Mulank is the day you were born, added until one digit is left: 29 becomes 2 + 9 = 11, then 1 + 1 = 2.',
};
const SCENE: Record<GuideCode, SceneName> = {purpose: 'adarshh-fitting', rashi: 'adarshh-portrait', mulank: 'adarshh-portrait'};
const find = (code: string) => GUIDES.find((g) => g.code === code);

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const guide = find((await params).code);
  return guide ? {title: guide.title, description: INTRO[guide.code], alternates: {canonical: `/shop-by/${guide.code}`}} : {};
}

export default async function ShopBy({params}: Props) {
  const guide = find((await params).code);
  if (!guide) notFound();
  return (
    <div className="w">
      <div className="crumbs"><Link prefetch={false} href="/">Home</Link> / <b>{guide.title}</b></div>
      <div className="lhead has-scene"><div><h1 className="disp">{guide.title}</h1><p>{INTRO[guide.code]}</p></div><SceneFrame name={SCENE[guide.code]} sizes="(max-width: 1020px) 100vw, 50vw" eager /></div>
      <nav className="chips" aria-label="Ways to shop">{GUIDES.map((g) => <Link prefetch={false} key={g.code} className={`pill${g === guide ? ' on' : ''}`} aria-current={g === guide ? 'page' : undefined} href={`/shop-by/${g.code}`}>{g.title}</Link>)}</nav>
      <div style={{marginTop: 24}}><GuideTiles entries={guideEntries(guide.code, await loadCategories())} /></div>
      <p className="fine" style={{marginTop: 26}}>These are traditional associations, not a promise of results.{guide.code === 'mulank' && <> Not sure of your number? <Link prefetch={false} className="lnk" href="/#finder">Work it out here</Link>.</>}</p>
    </div>
  );
}
