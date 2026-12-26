'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {type CartView} from '@/lib/cart';
import {inr} from '@/lib/format';
import {AddOns} from './AddOns';
import {Icon} from './ui';

/** The cart drawer: slides in after “Add to cart” with the piece, the total and the way to checkout. */
export type Added = {title: string; variant: string; pricePaise: string; qty: number; image: string | null; cart: CartView};
export const announceAdded = (a: Added) => window.dispatchEvent(new CustomEvent<Added>('cs-added', {detail: a}));

export function CartDrawer() {
  const [item, setItem] = useState<Added | null>(null);
  useEffect(() => {
    const on = (e: Event) => setItem((e as CustomEvent<Added>).detail);
    window.addEventListener('cs-added', on);
    return () => window.removeEventListener('cs-added', on);
  }, []);
  useEffect(() => {
    if (!item) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setItem(null); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [item]);
  if (!item) return null;
  const close = () => setItem(null);
  const count = item.cart.items.reduce((s, i) => s + i.qty, 0);
  return (
    <div className="sheet-bg" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheet cartsheet" role="dialog" aria-modal="true" aria-label="Added to your cart">
        <div className="sheet-head"><b>Added to your cart</b><button className="x" onClick={close} aria-label="Close"><Icon name="close" /></button></div>
        <div className="drawer-line">
          <div className="pic">{item.image && <img src={item.image} alt="" />}</div>
          <div><b className="t">{item.title}</b><span className="hint">{[item.variant, item.qty > 1 && `${item.qty} pieces`].filter(Boolean).join(' · ')}</span><span className="price">{inr((BigInt(item.pricePaise) * BigInt(item.qty)).toString())}</span></div>
        </div>
        <AddOns have={item.cart.items.map((i) => i.variantId)} onAdded={(cart) => setItem({...item, cart})} count={2} />
        <div className="sheet-foot">
          <div className="between"><span>Total for {count} {count === 1 ? 'piece' : 'pieces'}, with delivery</span><b className="price">{inr(item.cart.breakdown.totalPaise)}</b></div>
          <Link className="btn block" href="/checkout" onClick={close}>Checkout</Link>
          <div className="between"><Link className="lnk" href="/cart" onClick={close}>View cart</Link><button className="lnk" onClick={close}>Keep shopping</button></div>
        </div>
      </div>
    </div>
  );
}
