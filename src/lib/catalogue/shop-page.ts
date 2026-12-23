import { pageRange } from "../pagination";
import { kitchenProducts } from "./collections";
import type { ProductFamily } from "./families";
import { searchProducts, sortProducts } from "./format";
import type { ShopQuery } from "./shop-address";
import type { Brand, Category, Product } from "./types";

type Filters = { brands: readonly Brand[]; categories: readonly Category[] };

/** Run on the server, before passing cards to the client. Facets omit their own
 * constraint, e.g. a brand count still respects search and category/Kitchen. */
export function shopPage(families: readonly ProductFamily[], { brands, categories }: Filters, query: ShopQuery = {}, picked: readonly string[] = []) {
  const { page = 1, perPage = 12, sort = "featured", search = "" } = query;
  const category = categories.find(c => c.slug === query.category);
  const kitchen = !query.category && query.need === "kitchen";
  const selected = new Set(brands.filter(b => query.brand?.includes(b.slug)).map(b => b.id));
  const byBrand = new Map(brands.map(b => [b.id, b]));
  const choices = new Set(picked);
  const owner = new Map<Product, ProductFamily>();
  for (const family of families) {
    // Preserve the usual opening size on equal search scores.
    const opening = family.sizes.find(p => choices.has(p.sku)) ?? family.sizes.find(p => p.sku === family.defaultSku);
    if (opening) owner.set(opening, family);
    for (const size of family.sizes) owner.set(size, family);
  }

  const hits = searchProducts([...owner.keys()], search, byBrand, categories);
  const inKitchen = new Set(kitchenProducts(hits, brands));
  const brandHits = new Map(brands.map(b => [b.id, new Set<string>()]));
  const categoryHits = new Map(categories.map(c => [c.id, new Set<string>()]));
  const kitchenHits = new Set<string>();
  const all = new Set<string>();
  const matches = new Map<ProductFamily, Product>();

  // A family can span two brands or categories. Aggregate the combinations
  // in the search results so sheet drafts never count that family twice.
  const facets = new Map<string, Map<ProductFamily, Set<string>>>();
  function record(key: string, family: ProductFamily, brand: string) {
    const group = facets.get(key) ?? new Map<ProductFamily, Set<string>>();
    const slugs = group.get(family) ?? new Set<string>();
    group.set(family, slugs.add(brand));
    facets.set(key, group);
  }
  const categoryById = new Map(categories.map(c => [c.id, c.slug]));
  for (const size of hits) {
    const family = owner.get(size)!;
    const slug = byBrand.get(size.brandId)?.slug ?? "";
    record("all", family, slug);
    record("category:" + categoryById.get(size.categoryId), family, slug);
    if (inKitchen.has(size)) record("need:kitchen", family, slug);
    const brandMatches = !selected.size || selected.has(size.brandId);
    const categoryMatches = kitchen ? inKitchen.has(size) : !category || category.id === size.categoryId;
    if (categoryMatches) brandHits.get(size.brandId)?.add(family.id);
    if (!brandMatches) continue;
    all.add(family.id);
    categoryHits.get(size.categoryId)?.add(family.id);
    if (inKitchen.has(size)) kitchenHits.add(family.id);
    // One size must satisfy all filters together. Keep siblings on the card.
    if (categoryMatches && !matches.has(family)) matches.set(family, size);
  }

  const bestSellerCount = [...matches.keys()].filter(f => f.bestSeller).length;
  const ordered = sort === "featured"
    ? [...matches.values()].sort((a, b) => Number(owner.get(b)!.bestSeller) - Number(owner.get(a)!.bestSeller))
    : sortProducts([...matches.values()], sort);
  const range = pageRange(ordered.length, Number.isSafeInteger(page) ? page : 1, perPage);
  const offset = (range.page - 1) * perPage;

  return {
    ...range, perPage,
    facets: Object.fromEntries(Array.from(facets, ([key, group]) => {
      const totals = new Map<string, number>();
      for (const slugs of group.values()) {
        const set = JSON.stringify([...slugs].sort());
        totals.set(set, (totals.get(set) ?? 0) + 1);
      }
      return [key, Array.from(totals, ([set, count]) => ({ brands: JSON.parse(set) as string[], count }))];
    })),
    families: ordered.slice(offset, range.to).map(size => {
      const family = owner.get(size)!;
      return family.defaultSku === size.sku ? family : { ...family, defaultSku: size.sku };
    }),
    counts: {
      all: all.size, kitchen: kitchenHits.size,
      brand: Object.fromEntries(brands.map(b => [b.slug, brandHits.get(b.id)!.size])),
      category: Object.fromEntries(categories.map(c => [c.slug, categoryHits.get(c.id)!.size])),
    },
    bestSellerCount,
    // Exclusive page-relative boundary for metadata only. Keep the grid continuous.
    bestSellerEnd: sort === "featured" && !search.trim()
      ? Math.max(0, Math.min(bestSellerCount, range.to) - offset) : null,
  };
}
