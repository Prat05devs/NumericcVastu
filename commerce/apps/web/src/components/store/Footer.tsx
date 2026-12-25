import Link from 'next/link';
import type {NavItem} from './nav';
import {SHOP} from './ui';

export function Footer({nav}: {nav: NavItem[]}) {
  return (
    <footer className="ftr">
      <div className="w cols">
        <div>
          <Link prefetch={false} className="logo" href="/" style={{textAlign: 'left', display: 'inline-block'}}><b>NumericcVaastu</b><small>Crystal</small></Link>
          <p style={{marginTop: 16}}>Vaastu pieces for the home, bracelets, jewellery, rudraksha and malas, chosen with guidance from Adarshh Panndey. Prices include all taxes and delivery.</p>
          <p style={{marginTop: 12}}><a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp {SHOP.phone}</a><a href={`mailto:${SHOP.email}`}>{SHOP.email}</a></p>
        </div>
        <div><h3>Shop</h3>{nav.map((n) => <Link prefetch={false} key={n.href} href={n.href}>{n.label}</Link>)}</div>
        <div><h3>Help</h3><Link prefetch={false} href="/policies/shipping-policy">Delivery</Link><Link prefetch={false} href="/policies/returns-policy">Returns</Link><Link prefetch={false} href="/consultation">Ask for guidance</Link><Link prefetch={false} href="/guides">Guides</Link><Link prefetch={false} href="/account">Your orders</Link></div>
        <div><h3>NumericcVaastu</h3><a href={`${SHOP.main}/consultations`}>Consultations</a><a href={`${SHOP.main}/courses`}>Courses</a><a href={`${SHOP.main}/numerology-calculator`}>Free calculator</a><a href={`${SHOP.main}/about`}>About Adarshh</a></div>
      </div>
      <div className="legal"><div className="w"><span>© {new Date().getFullYear()} NumericcVaastu Training &amp; Consultancy LLP</span><span><Link prefetch={false} href="/policies/privacy-policy">Privacy</Link> · <Link prefetch={false} href="/policies/terms">Terms</Link> · <Link prefetch={false} href="/policies/returns-policy">Refunds</Link></span></div></div>
    </footer>
  );
}
