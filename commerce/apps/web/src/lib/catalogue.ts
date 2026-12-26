import {apiGet} from './server-api';

export type Filter = {code: string; label: string; type: string; unit: string | null; options: {value: string; label: string}[]};
/** A category, how many pieces it has, and only the filter values found on them. */
export type StoreCategory = {slug: string; title: string; intro: string | null; products: number; filters: Filter[]};

export const loadCategories = async (): Promise<StoreCategory[] | null> => (await apiGet<StoreCategory[]>('/categories', {revalidate: 120}))?.data ?? null;

/** The filters several categories share, with every value found in any of them. */
export function sharedFilters(categories: StoreCategory[], codes: readonly string[]): Filter[] {
  return codes.flatMap((code) => {
    const found = categories.flatMap((c) => c.filters.filter((f) => f.code === code));
    const options = new Map(found.flatMap((f) => f.options.map((o) => [o.value, o])));
    return found[0] ? [{...found[0], options: [...options.values()]}] : [];
  });
}

/** A varied handful: the first piece of each category, then whatever follows. */
export function varied<T extends {category?: string}>(pieces: T[], count: number): T[] {
  const first = pieces.filter((p, i) => pieces.findIndex((x) => x.category === p.category) === i);
  return [...first, ...pieces.filter((p) => !first.includes(p))].slice(0, count);
}
