'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {NavItem} from './nav';
import {Tile} from './photos';

/** Is this nav item the shop section the visitor is in? (Shown with the gold underline.) */
function isCurrent(nav: NavItem[], item: NavItem, path: string, search: string) {
  const [base, query] = item.href.split('?');
  if (base !== path) return base!.startsWith('/shop-by/') && path.startsWith(`${base}/`);
  if (query) return search.includes(query);
  return !nav.some((o) => o !== item && o.href.startsWith(`${base}?`) && search.includes(o.href.split('?')[1]!));
}

/**
 * Desktop category row with mega-menu panels. Hover opens after a short pause and closes after a grace period (no
 * flicker when the pointer crosses a gap); the chevron button opens it from the keyboard; Escape closes and returns focus.
 */
export function MegaNav({nav}: {nav: NavItem[]}) {
  const path = usePathname();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => { setSearch(window.location.search); setOpen(null); }, [path]);
  const clear = () => { if (timer.current) clearTimeout(timer.current); };
  const openSoon = (i: number) => { clear(); timer.current = setTimeout(() => setOpen(i), open === null ? 140 : 0); };
  const closeSoon = () => { clear(); timer.current = setTimeout(() => setOpen(null), 260); };
  const close = useCallback((focus?: number) => { clear(); setOpen(null); if (focus !== undefined) triggers.current[focus]?.focus(); }, []);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close(open); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, close]);
  useEffect(() => () => clear(), []);

  return (
    <nav className="mnav-row" aria-label="Shop by category" onMouseLeave={closeSoon}>
      <ul className="w">
        {nav.map((item, i) => {
          const current = isCurrent(nav, item, path, search);
          const panel = Boolean(item.columns);
          return (
            <li key={item.label} onMouseEnter={() => (panel ? openSoon(i) : closeSoon())} className={open === i ? 'is-open' : undefined}>
              <Link prefetch={false} href={item.href} className="mnav-link" aria-current={current ? 'page' : undefined} onClick={() => close()}>{item.label}</Link>
              {panel && (
                <button type="button" className="mnav-caret" ref={(el) => { triggers.current[i] = el; }} aria-expanded={open === i} aria-controls={`mnav-${i}`} aria-label={`${item.label} menu`} onClick={() => (open === i ? close() : setOpen(i))}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
              )}
              {panel && open === i && (
                <div className="mnav-panel" id={`mnav-${i}`} onMouseEnter={clear}>
                  <div className="w mnav-grid" style={{'--cols': item.columns!.reduce((n, c) => n + (c.grid ? 2 : 1), 0)} as React.CSSProperties}>
                    {item.columns!.map((col) => (
                      <div key={col.title} className={col.grid ? 'mnav-col wide' : 'mnav-col'}>
                        <h3>{col.title}</h3>
                        <ul className={`mnav-list${col.grid ? ' grid' : ''}${col.links[0]?.photo ? ' photos' : ''}`}>
                          {col.links.map((l) => <li key={l.label}><Link prefetch={false} href={l.href} onClick={() => close()}>{l.photo && <Tile src={l.photo} />}<span>{l.label}{l.note && <small>{l.note}</small>}</span></Link></li>)}
                        </ul>
                      </div>
                    ))}
                    <Link prefetch={false} href={item.href} className="mnav-all" onClick={() => close()}>{item.all}</Link>
                    {item.feature && (
                      <Link prefetch={false} href={item.feature.href} className="mnav-feature" onClick={() => close()}>
                        <Tile src={item.feature.photo} />
                        <b>{item.feature.title}</b>
                        <span className="t">{item.feature.text}</span>
                        <span className="lnk">{item.feature.cta}</span>
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Slims the header once the page scrolls, so it takes less room while browsing. */
export function HeaderScroll() {
  useEffect(() => {
    const hdr = document.querySelector('.cs .hdr');
    if (!hdr) return;
    // Slimming shortens the page a little, so it goes back only well above the point where it started: one line would flicker.
    const on = () => hdr.classList.toggle('slim', window.scrollY > (hdr.classList.contains('slim') ? 24 : 80));
    on();
    window.addEventListener('scroll', on, {passive: true});
    return () => window.removeEventListener('scroll', on);
  }, []);
  return null;
}
