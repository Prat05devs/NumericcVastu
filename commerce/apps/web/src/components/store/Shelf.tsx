import Link from 'next/link';
import {filterPath} from './forms';

/** The home page's opening picture: pieces we sell, cut out of their own photos and standing on one shelf. `width` is the share of the shelf each one takes. */
const PIECES = [
  {photo: 'bowl', name: 'Bowls', href: filterPath('vaastu-and-home', {product_form: 'Bowl'}), w: 382, h: 300, width: 13.5},
  {photo: 'pyramid', name: 'Pyramids', href: filterPath('vaastu-and-home', {product_form: 'Pyramid'}), w: 407, h: 380, width: 14.5},
  {photo: 'tower', name: 'Towers', href: filterPath('stones-and-towers', {product_form: 'Tower'}), w: 155, h: 520, width: 5.6},
  {photo: 'tree', name: 'Crystal trees', href: filterPath('vaastu-and-home', {product_form: 'Tree'}), w: 503, h: 600, width: 25},
  {photo: 'elephant', name: 'Elephants', href: filterPath('vaastu-and-home', {product_form: 'Elephant'}), w: 405, h: 320, width: 12},
  {photo: 'sphere', name: 'Crystal balls', href: filterPath('stones-and-towers', {product_form: 'Sphere'}), w: 299, h: 300, width: 9.5},
  {photo: 'ganesha', name: 'Ganesha', href: filterPath('vaastu-and-home', {product_form: 'Ganesha'}), w: 260, h: 420, width: 8},
  {photo: 'bracelet', name: 'Bracelets', href: filterPath('crystals', {product_form: 'Bracelet'}), w: 322, h: 300, width: 10.5},
];

export function Shelf({shown}: {shown: (href: string) => boolean}) {
  return (
    <ul className="shelf" aria-label="On our shelf">
      {PIECES.filter((p) => shown(p.href)).map((p, i) => (
        <li key={p.photo} style={{'--w': p.width, '--i': i} as React.CSSProperties}>
          <Link prefetch={false} href={p.href}><img src={`/shop/shelf/${p.photo}.webp`} alt="" width={p.w} height={p.h} fetchPriority={p.photo === 'tree' ? 'high' : undefined} /><span>{p.name}</span></Link>
        </li>
      ))}
    </ul>
  );
}
