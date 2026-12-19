import { categoryLabel } from "./category-labels";
import { normalizeSearch, searchGroups } from "./search-synonyms";
import type { Brand, Category, Product } from "./types";

/**
 * Catalogue presentation, as pure functions.
 *
 * Split out of `queries.ts` when the catalogue moved to Supabase: reading is
 * now asynchronous and server-only, but naming, sorting and searching are
 * neither. Client components — the cart drawer, the checkout summary, the
 * mobile menu — need these and must not drag a database client into the
 * browser bundle to get them.
 */

/** "Multipurpose Detergent Lemon Fresh" — brand and pack size are shown separately. */
export function productName(product: Product): string {
  return `${product.family} ${product.variant}`.trim();
}

/** The full shelf name, when the brand is already to hand. */
export function fullProductNameWith(product: Product, brand: Brand | undefined): string {
  return [brand?.name, productName(product), product.packSize].filter(Boolean).join(" ");
}

export type SortKey = "featured" | "price-asc" | "price-desc" | "name";

export function sortProducts(list: Product[], sort: SortKey): Product[] {
  const sorted = [...list];
  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "name":
      return sorted.sort((a, b) => productName(a).localeCompare(productName(b)));
    default:
      return sorted.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
  }
}

export function searchProducts(
  list: Product[], term: string, brandsById: ReadonlyMap<string, Brand>, categories: readonly Category[] = [],
): Product[] {
  const groups = searchGroups(term);
  if (!groups.length) return list;
  const labels = new Map(categories.map(c => [c.id, [categoryLabel(c, "en"), categoryLabel(c, "sw")]]));
  const ranked: { product: Product; score: number }[] = [];
  for (const product of list) {
    const title = normalizeSearch([brandsById.get(product.brandId)?.name, productName(product)].join(" "));
    const fields = normalizeSearch([
      title, product.sku, product.packSize, ...(labels.get(product.categoryId) ?? []),
      product.description, product.descriptions?.en, product.descriptions?.sw,
    ].join(" "));
    let score = 0;
    const matches = groups.every(options => {
      const inTitle = options.findIndex(words => words.every(word => title.includes(word)));
      if (inTitle >= 0) {
        score += inTitle === 0 ? 2 : 1;
        return true;
      }
      return options.some(words => words.every(word => fields.includes(word)));
    });
    if (matches) ranked.push({ product, score });
  }
  return ranked.sort((a, b) => b.score - a.score).map(hit => hit.product);
}
