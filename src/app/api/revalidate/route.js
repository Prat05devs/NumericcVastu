import {revalidateTag} from 'next/cache';
import {safeSecretEqual} from '../../../lib/report/secretEqual';
import {limit} from '../../../lib/rateLimit';
import {JOURNAL_CACHE_TAG} from '../../../lib/journal';
import {FIGURES_CACHE_TAG} from '../../../lib/figures';

/** What the back office may refresh, by the name it sends in `tags`. */
const TAGS = {journal: JOURNAL_CACHE_TAG, figures: FIGURES_CACHE_TAG};

/**
 * Called by the back office (commerce API job `site.revalidate`) when a journal post is published, edited while live or
 * unpublished, or the website's numbers are saved, so the change shows at once instead of within a minute. Every page
 * reads them through a cache tag, so refreshing that tag is all it takes. Bearer SITE_REVALIDATE_SECRET.
 */
export async function POST(request) {
  const slow = limit(request, 'revalidate', 60, 60_000);
  if (slow) return slow;
  const secret = process.env.SITE_REVALIDATE_SECRET;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || !given || !safeSecretEqual(given, secret)) return Response.json({error: 'Unauthorized'}, {status: 401});
  const {tags} = await request.json().catch(() => ({}));
  for (const name of Array.isArray(tags) ? tags : []) if (Object.hasOwn(TAGS, name)) revalidateTag(TAGS[name], 'max');
  return Response.json({ok: true});
}
