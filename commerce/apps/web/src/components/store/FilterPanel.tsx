'use client';
import {useEffect, useRef, type ReactNode} from 'react';

/**
 * The filters beside the products, which scroll by themselves (.fl in store.css): the products stay still meanwhile.
 * The page moves on as usual when the filters all fit, or while part of the panel is still below the window, as it is
 * near the top of a page; otherwise their end could not be reached.
 */
export function FilterPanel({children}: {children: ReactNode}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = panel.current!;
    let inView = false;
    const update = () => el.classList.toggle('alone', inView && el.scrollHeight > el.clientHeight);
    const seen = new IntersectionObserver(([entry]) => { inView = entry!.intersectionRatio > .98; update(); }, {threshold: [.98]});
    seen.observe(el);
    el.addEventListener('toggle', update, true); // a group opened or closed; the event does not bubble
    return () => { seen.disconnect(); el.removeEventListener('toggle', update, true); };
  }, []);
  return <aside ref={panel} className="fl">{children}</aside>;
}
