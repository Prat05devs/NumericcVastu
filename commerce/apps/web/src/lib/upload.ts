'use client';
import {post} from '@/lib/client';

/**
 * Uploads a file through the API's two-step flow: ask a presign endpoint for a short-lived URL, then PUT the bytes.
 * In production the URL points at object storage (no cookies sent); with the local driver it is the API itself, which
 * needs the session cookie and CSRF header. Used for product photos, lab-report PDFs and journal images.
 */
type Presigned = {url: string; headers: Record<string, string>; objectKey: string; publicUrl?: string};
type Uploaded = {objectKey: string; publicUrl?: string};

export async function uploadFile(presignPath: string, body: Blob, contentType: string, extra: Record<string, unknown> = {}): Promise<Uploaded | {error: string}> {
  const pre = await post<Presigned>(presignPath, {contentType, ...extra});
  if (!pre.ok) return {error: pre.error.message};
  const local = pre.data.url.includes('/api/v1/admin/uploads/');
  const csrf = decodeURIComponent(document.cookie.split('; ').find((c) => c.startsWith('sc_csrf='))?.slice(8) ?? '');
  const put = await fetch(local ? pre.data.url.slice(pre.data.url.indexOf('/api/v1/')) : pre.data.url, {
    method: 'PUT', body, headers: {...pre.data.headers, ...(local && {'X-CSRF-Token': csrf})}, credentials: local ? 'include' : 'omit',
  }).catch(() => null);
  if (!put?.ok) return {error: 'Upload failed. Check the connection and try again.'};
  return {objectKey: pre.data.objectKey, publicUrl: pre.data.publicUrl};
}

/**
 * Shrinks a photo in the browser before upload: at most `maxWidth` pixels wide, re-encoded as WebP. The main website
 * serves images as they are (no image server on the hosting), so this is what keeps article pages fast.
 */
export async function compressImage(file: File, maxWidth = 1600, quality = 0.82): Promise<{blob: Blob; type: string}> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return {blob: file, type: file.type};
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await canvas.convertToBlob({type: 'image/webp', quality}).catch(() => null);
  // Keep the original if the browser cannot encode WebP or the result is not smaller.
  return blob && blob.type === 'image/webp' && blob.size < file.size ? {blob, type: 'image/webp'} : {blob: file, type: file.type};
}
