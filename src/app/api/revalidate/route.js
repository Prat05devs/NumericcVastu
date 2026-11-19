import {revalidateTag} from 'next/cache';
import {safeSecretEqual} from '../../../lib/report/secretEqual';
import {limit} from '../../../lib/rateLimit';
import {JOURNAL_CACHE_TAG} from '../../../lib/journal';

/**
 * Called by the back office (commerce API job `site.revalidate`) when a journal post is published, edited while live or
 * unpublished, so the change shows at once instead of within a minute. Every page that lists or shows posts reads them
 * through the journal cache tag, so refreshing that tag is all it takes. Bearer SITE_REVALIDATE_SECRET.
 */
export async function POST(request) {
  const slow = limit(request, 'revalidate', 60, 60_000);
  if (slow) return slow;
  const secret = process.env.SITE_REVALIDATE_SECRET;
  const given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!secret || !given || !safeSecretEqual(given, secret)) return Response.json({error: 'Unauthorized'}, {status: 401});
  revalidateTag(JOURNAL_CACHE_TAG, 'max');
  return Response.json({ok: true});
}
