import 'server-only';
import {setFigures} from '../data/stats';

/**
 * Brings the numbers saved in the back office (Website numbers) into data/stats.js. Await it before reading a figure
 * in a page, its metadata or a route; Next.js caches the answer, so calling it more than once costs nothing. Refreshed
 * every minute, and as soon as the team saves (app/api/revalidate). If the API is unreachable the last numbers stay.
 * Returns only the numbers the team has saved.
 */
export const FIGURES_CACHE_TAG = 'site-figures';
const apiUrl = () => (process.env.COMMERCE_API_URL || 'https://api.numericcvaastu.com').replace(/\/+$/, '');
export async function loadFigures() {
  try {
    const res = await fetch(`${apiUrl()}/api/v1/site/figures`, {next: {revalidate: 60, tags: [FIGURES_CACHE_TAG]}, signal: AbortSignal.timeout(5000)});
    if (!res.ok) return {};
    const saved = (await res.json())?.data ?? {};
    setFigures(saved);
    return saved;
  } catch {
    return {};
  }
}
