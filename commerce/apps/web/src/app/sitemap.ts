import {GUIDES, guidePath} from '@sc/contracts';
import type {MetadataRoute} from 'next';
import {stocked} from '@/components/store/nav';
import {loadCategories} from '@/lib/catalogue';
import {apiGet} from '@/lib/server-api';

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = (await loadCategories()) ?? [];
  const guides = GUIDES.flatMap((g) => [`/shop-by/${g.code}`, ...g.values.map((v) => guidePath(g.code, v)).filter((path) => stocked(categories, path))]);
  const fixed = ['', '/shop', ...categories.filter((c) => c.products > 0).map((c) => `/${c.slug}`), ...guides, '/custom-wristwatch', '/guides', '/consultation', '/track'].map((p) => ({url: `${site}${p}`, changeFrequency: 'daily' as const}));
  const products: {slug: string; isDemo: boolean}[] = [];
  let cursor: string | null | undefined;
  for (let i = 0; i < 40; i++) {
    const page = await apiGet<{slug: string; isDemo: boolean}[]>(`/products?limit=50${cursor ? `&cursor=${cursor}` : ''}`, {revalidate: 3600});
    if (!page) break;
    products.push(...page.data);
    cursor = page.meta.nextCursor;
    if (!cursor) break;
  }
  const articles = (await apiGet<{slug: string; isDemo: boolean}[]>('/articles', {revalidate: 3600}))?.data ?? [];
  return [...fixed, ...products.filter((p) => !p.isDemo).map((p) => ({url: `${site}/products/${p.slug}`})), ...articles.filter((g) => !g.isDemo).map((g) => ({url: `${site}/guides/${g.slug}`}))];
}
