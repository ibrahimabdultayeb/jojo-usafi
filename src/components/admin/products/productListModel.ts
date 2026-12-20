import type { ProductPatch } from "@/lib/admin/actions";
import type { AdminProduct } from "@/lib/admin/model";
import { FILTERS, matchesFilter } from "./productFilters";

/**
 * Pure pieces of the Products list record (ADMIN-UI W3-PRODUCTS-LIST).
 * Everything here reads fields the catalogue really has; nothing is estimated.
 */

export type StockLevel = "out" | "low" | "ok";

/** Same rule as the Low stock / Out of stock filters: AVAILABLE stock against the product's own alert level. */
export function stockLevel(available: number, threshold: number): StockLevel {
  if (available <= 0) return "out";
  return available <= threshold ? "low" : "ok";
}

/**
 * The small stock bar. The scale is four times the product's low-stock alert,
 * so the tick (the alert level) always sits a quarter of the way along and a
 * full bar means "comfortably above the alert". Values are shares of the track (0–1).
 */
export function stockBar(available: number, threshold: number) {
  const scale = Math.max(threshold * 4, 1);
  const fill = Math.min(Math.max(available, 0) / scale, 1);
  return { fill, tick: threshold > 0 ? threshold / scale : null };
}

/** The status keys a product carries (for the status tabs and their counts). */
export function statusTags(product: AdminProduct, missingCosts?: ReadonlySet<string>): string[] {
  const tags: string[] = FILTERS.filter(f => f.key !== "all" && matchesFilter(product, f.key, missingCosts)).map(f => f.key);
  if (missingCosts?.has(product.sku)) tags.push("no-cost");
  return tags;
}

const LIFECYCLES = ["active", "hidden", "archived"] as const;

/**
 * The patch the product editor would send to flip only the website switch:
 * every other field is re-sent exactly as it is. Null when the record cannot be
 * saved safely from the list (no version to guard the write, or a lifecycle the
 * action does not accept), in which case the list shows the state read-only.
 */
export function visibilityPatch(product: AdminProduct, visible: boolean): ProductPatch | null {
  if (!product.updatedAt) return null;
  const lifecycle = LIFECYCLES.find(value => value === product.lifecycle);
  if (!lifecycle) return null;
  return {
    priceTzs: product.price,
    offerPriceTzs: product.offerPrice,
    storefrontVisible: visible,
    featured: product.featured,
    bestSeller: product.bestSeller,
    lifecycle,
  };
}

/** A saved local change wins until the server's copy is at least as new. */
export function withLocalVisibility(product: AdminProduct, local?: { visible: boolean; updatedAt: string }): AdminProduct {
  if (!local || (product.updatedAt && product.updatedAt > local.updatedAt)) return product;
  return { ...product, visible: local.visible, hidden: !local.visible, updatedAt: local.updatedAt };
}
