import type { Json } from "@/lib/supabase/types";

/** Same whitelist as the atomic RPC; variantLabel is not compared by sync. */
export const CONFLICT_COLUMNS = {
  displayName: "display_name", packSizeLabel: "pack_size_label",
  ean: "ean", itf14: "itf14", priceTzs: "price_tzs", offerPriceTzs: "offer_price_tzs",
  storefrontVisible: "storefront_visible", featured: "featured", bestSeller: "best_seller",
  lifecycle: "lifecycle", lowStockThreshold: "low_stock_threshold", sortPriority: "sort_priority",
  slug: "slug", brandName: "brand_id", categoryName: "category_id", description: "description",
} as const;

export function currentConflictValue(row: Record<string, unknown>, field: string): Json {
  if (field === "brandName" || field === "categoryName") {
    const relation = row[field === "brandName" ? "brands" : "categories"];
    const one = (Array.isArray(relation) ? relation[0] : relation) as { name: string } | null;
    return one?.name ?? "";
  }
  if (field === "description") {
    const content = row.product_content as { locale: string; description: string | null }[] | null;
    return content?.find(c => c.locale === "en")?.description ?? null;
  }
  const column = CONFLICT_COLUMNS[field as keyof typeof CONFLICT_COLUMNS];
  return (column ? row[column] : null) as Json ?? null;
}
