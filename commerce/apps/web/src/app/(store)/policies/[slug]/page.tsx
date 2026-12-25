import {DELIVERY_TIME} from '@sc/contracts';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {apiGet} from '@/lib/server-api';
import {date} from '@/lib/format';
import {Blocks, type Block} from '@/components/store/Blocks';
import {SHOP} from '@/components/store/ui';

type Page = {title: string; blocks: Block[]; seo: {title: string; description: string | null}; updatedAt: string};
const PAGES: [string, string][] = [['shipping-policy', 'Delivery'], ['returns-policy', 'Returns and refunds'], ['privacy-policy', 'Privacy'], ['terms', 'Terms']];
const load = (slug: string) => apiGet<Page>(`/pages/${slug}`, {revalidate: 300, tags: ['cms']});
export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const p = (await load((await params).slug))?.data;
  return p ? {title: p.seo.title, description: p.seo.description ?? undefined} : {title: 'Policy'};
}
/** How delivery works, until a longer page is published in the back office (Content → shipping-policy). */
const DeliveryPolicy = () => <>
  <p>We deliver across India. Every order arrives within {DELIVERY_TIME} of payment, and delivery is included in the price you see.</p>
  <p>When your order is dispatched, we email you the courier’s name and your tracking ID. Open the courier’s website from that email and enter the ID to follow your parcel. New parcels can take a day to appear there. You can also see the tracking ID on your order page, or on <Link className="lnk" href="/track">Track your order</Link>.</p>
  <p>If your order has not arrived in {DELIVERY_TIME}, or it arrives damaged, write to us on <a className="lnk" href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {SHOP.phone}</a> with your order number.</p>
</>;

export default async function PolicyPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const p = (await load(slug))?.data;
  if (!p && !PAGES.some(([s]) => s === slug)) notFound();
  return (
    <div className="w" style={{paddingTop: 30}}>
      <div className="acct">
        <nav className="side-nav" aria-label="Policies">{PAGES.map(([s, t]) => <Link key={s} href={`/policies/${s}`} aria-current={s === slug ? 'page' : undefined}>{t}</Link>)}</nav>
        <article className="article" style={{margin: 0}}>
          <h1 className="disp" style={{fontSize: 'clamp(32px,4vw,44px)'}}>{p?.title ?? PAGES.find(([s]) => s === slug)![1]}</h1>
          {slug === 'shipping-policy' && <div className="facts" style={{marginTop: 18}}><div><span>Charges</span>Included in every price</div><div><span>Payment</span>Prepaid only</div><div><span>Delivery time</span>{DELIVERY_TIME}, across India</div><div><span>Tracking</span>Courier and tracking ID by email</div></div>}
          {p ? <><Blocks blocks={p.blocks} /><p className="hint" style={{marginTop: 22}}>Last updated {date(p.updatedAt)}</p></>
            : slug === 'shipping-policy' ? <DeliveryPolicy /> : <p>This page is being finalised. For any question about delivery, returns or your data, write to <a className="lnk" href={`mailto:${SHOP.email}`}>{SHOP.email}</a> or <a className="lnk" href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {SHOP.phone}</a>.</p>}
        </article>
      </div>
    </div>
  );
}
