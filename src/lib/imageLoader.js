'use client';

/**
 * next/image loader for a host that cannot resize images (Hostinger has no sharp): photos under /images are served
 * from pre-made sizes in /images/w256, /w640 and /w1080 (made by scripts/image-sizes.mjs), the original above that.
 * Anything else (remote back-office images, SVGs, the size folders themselves) is returned unchanged.
 */
const WIDTHS = [256, 640, 1080];

export default function imageLoader({src, width}) {
  if (!src.startsWith('/images/') || !/\.(webp|jpe?g|png)$/i.test(src) || /^\/images\/w\d+\//.test(src)) return src;
  const size = WIDTHS.find((w) => width <= w);
  return size ? `/images/w${size}${src.slice('/images'.length)}` : src;
}
