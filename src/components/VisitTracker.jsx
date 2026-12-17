'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {trackClick, trackView} from '../lib/analytics';

/** Counts page views and the links clicked inside blog posts (lib/analytics.js). Renders nothing. */
export default function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => { trackView(pathname); }, [pathname]);
  useEffect(() => {
    const onClick = (event) => {
      const link = event.target instanceof Element && event.target.closest('.blog-article a[href]');
      if (link && location.pathname.startsWith('/blog/')) trackClick(location.pathname, link.href);
    };
    document.addEventListener('click', onClick, {capture: true, passive: true});
    return () => document.removeEventListener('click', onClick, {capture: true});
  }, []);
  return null;
}
