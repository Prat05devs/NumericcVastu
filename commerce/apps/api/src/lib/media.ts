import {env} from '../config/env.js';

/** Public URL for a stored object. Local driver serves through the API; S3-compatible storage through its CDN URL. */
export function mediaUrl(objectKey: string): string {
  const base = env().PUBLIC_MEDIA_BASE_URL;
  return base ? `${base.replace(/\/$/, '')}/${objectKey}` : `${env().API_BASE_URL}/api/v1/media/${objectKey}`;
}

/** Prisma arguments for a product's first public photo, the one shown beside its name in lists, carts and orders. */
export const FIRST_PHOTO = {where: {visibility: 'PUBLIC', authorized: true}, orderBy: {position: 'asc'}, take: 1} as const;
export const firstPhotoUrl = (media: {objectKey: string}[] | undefined) => (media?.[0] ? mediaUrl(media[0].objectKey) : null);
