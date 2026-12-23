import { SKU_PATTERN } from "../domain/sku";
import { kitchenProducts } from "./collections";
import { complements } from "./complements";
import { searchProducts, sortProducts } from "./format";
import { readShopQuery, type ShopQuery } from "./shop-address";
import { SEARCH_BATCH, SKU_BATCH, shelfPack, type ShelfPage } from "./shelf";
import type { Catalogue } from "./types";

type ShelfRequest =
  | { mode: "packs" | "suggestions"; skus: string[] }
  | { mode: "search"; offset: number }
  | { mode: "shop"; offset: number; query: ShopQuery };

export function readShelfRequest(params: URLSearchParams): ShelfRequest | null {
  const mode = params.get("mode");
  if (params.getAll("mode").length !== 1 || params.size > 32) return null;
  if (mode === "packs" || mode === "suggestions") {
    const skus = params.getAll("sku");
    if (skus.length + 1 !== params.size || !skus.length || skus.length > SKU_BATCH ||
        skus.some(sku => !SKU_PATTERN.test(sku))) return null;
    return { mode, skus: [...new Set(skus)] };
  }

  const start = params.get("offset") ?? "0";
  if (!/^(0|[1-9]\d{0,5})$/.test(start) || params.getAll("offset").length > 1) return null;
  const offset = Number(start);
  if (mode === "search" && [...params.keys()].every(k => k === "mode" || k === "offset"))
    return { mode, offset };
  if (mode !== "shop") return null;
  for (const [key, val] of params) {
    if (key !== "brand" && params.getAll(key).length !== 1) return null;
    if (!["mode", "offset", "category", "need", "brand", "sort", "q"].includes(key)) return null;
    if (key === "q") {
      if (val.length > 200 || /[\p{Cc}]/u.test(val)) return null;
    } else if (!/^[a-zA-Z0-9._-]{1,80}$/.test(val)) return null;
  }
  return { mode, offset, query: readShopQuery(params) };
}

// Keep the pack grid and its later batches in exactly the same order.
// The separate family pager uses shopPage instead.
export function shopPacks({ products, brands, categories }: Catalogue, query: ShopQuery) {
  const { category, brand = [], need, sort = "featured", search = "" } = query;
  const group = categories.find(c => c.slug === category);
  const selected = new Set(brands.filter(b => brand.includes(b.slug)).map(b => b.id));
  let list = products.filter(p => (!group || group.id === p.categoryId) &&
    (!selected.size || selected.has(p.brandId)));
  if (need === "kitchen" && !category) list = kitchenProducts(list, brands);
  if (sort === "featured") list = sortProducts(list, sort);
  list = searchProducts(list, search, new Map(brands.map(b => [b.id, b])), categories);
  return sort === "featured" ? list : sortProducts(list, sort);
}

// Counts are all the filter sheet needs. Keep the query and kitchen rules
// identical to the grid without shipping records for unopened pages.
export type ShopCounts = Record<string, Record<string, number>>;
export function shopCounts({ products, brands, categories }: Catalogue, query: string): ShopCounts {
  const byId = new Map(brands.map(b => [b.id, b]));
  const groups = new Map(categories.map(c => [c.id, c.slug]));
  const matches = searchProducts(products, query, byId, categories);
  const kitchen = new Set(kitchenProducts(matches, brands));
  const counts: ShopCounts = {};
  for (const product of matches) {
    const brand = byId.get(product.brandId)?.slug;
    if (!brand) continue;
    const keys = ["all", "category:" + groups.get(product.categoryId)];
    if (kitchen.has(product)) keys.push("need:kitchen");
    for (const key of keys) {
      const group = counts[key] ??= {};
      group[brand] = (group[brand] ?? 0) + 1;
    }
  }
  return counts;
}

export function readShelf(catalogue: Catalogue, request: ShelfRequest): ShelfPage {
  const products = catalogue.products.filter(p => p.publishable);
  const visible = { ...catalogue, products };
  if ("skus" in request) {
    const bySku = new Map(products.map(p => [p.sku, p]));
    const lines = request.skus.flatMap(sku => bySku.get(sku) ?? []);
    if (request.mode === "packs") return { products: lines.map(shelfPack), more: false };
    const seen = new Set(lines.map(p => p.familyId || p.sku));
    const suggestions = [];
    for (const line of lines) {
      for (const product of complements(line, visible)) {
        const key = product.familyId || product.sku;
        if (!product.inStock || seen.has(key)) continue;
        seen.add(key);
        suggestions.push(shelfPack(product));
        if (suggestions.length === 4) return { products: suggestions, more: false };
      }
    }
    return { products: suggestions, more: false };
  }
  const list = request.mode === "shop" ? shopPacks(visible, request.query) : products;
  const end = request.offset + (request.mode === "shop" ? SKU_BATCH : SEARCH_BATCH);
  return { products: list.slice(request.offset, end).map(shelfPack), more: end < list.length };
}
