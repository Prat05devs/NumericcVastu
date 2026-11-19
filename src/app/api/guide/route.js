import {guideEntries, guidePrices} from '../../../data/guide';
import {getAllPosts} from '../../../lib/journal';

/**
 * The site guide's answers (data/guide.js), fetched by components/SiteGuide.jsx when a visitor reaches for the guide,
 * so they are not embedded in every page. Rebuilt at most once a minute, with the journal.
 */
export const dynamic = 'force-static';
export const revalidate = 60;

export async function GET() {
  return Response.json({entries: guideEntries(await getAllPosts()), prices: guidePrices()}, {headers: {'Cache-Control': 'public, max-age=300, stale-while-revalidate=86400'}});
}
