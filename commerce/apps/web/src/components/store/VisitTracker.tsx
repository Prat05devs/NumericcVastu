'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {trackView} from '@/lib/analytics';

/** Counts shop page views (lib/analytics.ts). Renders nothing. */
export function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => { trackView(pathname); }, [pathname]);
  return null;
}
