import type { Product } from "@/lib/catalogue/types";

export const curatedProducts = [
  ["EP01-A02", "Multix", "multix-5l"],
  ["EP05-A03", "Ozone", "ozone-15l"],
  ["EP09-A07", "Softi", "softi-500ml"],
  ["EP02-B06", "Chap Chap", "chap-chap-750ml"],
  ["EP04-A06", "Quack", "quack-750ml"],
  ["EP06-A03", "Tashu", "tashu-15l"],
] as const;

// Start only from published picks. Keep every size the card can switch to,
// in catalogue order for ties. An ungrouped pack is its own family.
export function curatedSizes(products: Product[]) {
  const families = new Set(products
    .filter(p => curatedProducts.some(([sku]) => p.sku === sku))
    .map(p => p.familyId || p.sku));
  return products.filter(p => families.has(p.familyId || p.sku));
}
