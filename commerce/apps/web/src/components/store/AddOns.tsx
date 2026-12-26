'use client';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import {get} from '@/lib/client';
import {setQty, type CartView} from '@/lib/cart';
import {inr} from '@/lib/format';
import {Pic, cleanTitle, type Card} from './ui';

/** Small pieces under this price are offered beside the cart; the list opens with one of each kind. */
const UNDER_PAISE = 100_000;
/** “Goes well with your order”: a few small pieces, each added in one tap. Shown only when there is something to offer. */
export function AddOns({have, onAdded, count = 3}: {have: string[]; onAdded: (cart: CartView) => void; count?: number}) {
  const [pieces, setPieces] = useState<Card[]>([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { void get<Card[]>(`/products?inStock=true&maxPrice=${UNDER_PAISE}&limit=16`).then((r) => r.ok && setPieces(r.data)); }, []);
  const offer = pieces.filter((p) => p.variantId && !have.includes(p.variantId)).slice(0, count);
  if (!offer.length) return null;
  async function add(p: Card) {
    setBusy(p.id); setError('');
    const r = await setQty(p.variantId!, 1);
    setBusy('');
    if (r.ok) onAdded(r.data); else setError(r.error.message);
  }
  return (
    <section className="addons" aria-label="Goes well with your order">
      <h3>Goes well with your order</h3>
      {offer.map((p) => (
        <div key={p.id} className="addon">
          <Link prefetch={false} href={`/products/${p.slug}`} aria-label={cleanTitle(p.title)}><Pic img={p.image} /></Link>
          <span><b>{cleanTitle(p.title)}</b><span className="price">{inr(p.fromPricePaise!)}</span></span>
          <button type="button" className="btn light sm" aria-label={`Add ${cleanTitle(p.title)}`} disabled={Boolean(busy)} onClick={() => add(p)}>{busy === p.id ? 'Adding…' : 'Add'}</button>
        </div>
      ))}
      {error && <p className="hint err" role="alert">{error}</p>}
    </section>
  );
}
