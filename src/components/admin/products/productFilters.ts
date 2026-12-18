import type { AdminProduct } from "@/lib/admin/model";

export const FILTERS = [
  { key: "all", label: "All" },
  { key: "attention", label: "Needs attention" },
  { key: "low-stock", label: "Low stock" },
  { key: "out-of-stock", label: "Out of stock" },
  { key: "hidden", label: "Hidden" },
  { key: "missing-image", label: "Missing image" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"] | "no-cost";

/*
 * Everything below counts AVAILABLE stock, not what is physically on the shelf.
 * A product with ten bottles in the store and ten promised to open orders
 * cannot be sold, so calling it "in stock" would send an operator to pick goods
 * that are already spoken for. The `product_shelf` view — which the storefront
 * and the home page's counts read — makes the same choice, so the two agree.
 */
export function badgesFor(product: AdminProduct) {
  const out: { label: string; tone: "warn" | "bad" | "neutral" | "info" }[] = [];
  if (product.available === 0) out.push({ label: "Out of stock", tone: "bad" });
  else if (product.available <= product.lowStockThreshold) out.push({ label: "Low stock", tone: "warn" });
  if (product.hidden) out.push({ label: "Hidden", tone: "neutral" });
  if (!product.image) out.push({ label: "Missing image", tone: "warn" });
  if (product.syncIssue) out.push({ label: "Sync issue", tone: "bad" });
  return out;
}

export function matchesFilter(product: AdminProduct, filter: FilterKey, missingCosts?: ReadonlySet<string>) {
  switch (filter) {
    case "no-cost":
      return missingCosts?.has(product.sku) ?? false;
    case "low-stock":
      return product.available > 0 && product.available <= product.lowStockThreshold;
    case "out-of-stock":
      return product.available === 0;
    case "hidden":
      return product.hidden;
    case "missing-image":
      return !product.image;
    case "attention":
      return badgesFor(product).length > 0;
    default:
      return true;
  }
}

export function productFilter(requested: string, showCosts = false): FilterKey {
  if (showCosts && (requested === "no-cost" || requested === "missing-cost")) return "no-cost";
  return FILTERS.find(item => item.key === requested)?.key ?? "all";
}
