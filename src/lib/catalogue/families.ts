import type { Product } from "./types";

/** One shop card: a product with its pack sizes inside. */
export interface ProductFamily {
  id: string;
  brandId: string;
  categoryId: string;
  /** Smallest first. Every size keeps its own SKU, price, photo and stock. */
  sizes: Product[];
  /** The size a card opens on. */
  defaultSku: string;
  /** True when any size is a best seller. */
  bestSeller: boolean;
}

/** The best-selling size in stock, else the first in stock, else the smallest. */
function openingSize(sizes: Product[]): Product {
  return sizes.find(size => size.bestSeller && size.inStock) ?? sizes.find(size => size.inStock) ?? sizes[0];
}

// Some imports leave every size_rank blank. Only compare recognised pack labels
// in that case, keeping explicit catalogue ranks and unknown units in source order.
function packRank(label: string): number | undefined {
  const match = /^(\d+(?:\.\d+)?)\s*(ML|LT?|KG|G)$/i.exec(label);
  if (!match) return undefined;
  return Number(match[1]) * (/^(LT?|KG)$/i.test(match[2]) ? 1000 : 1);
}

/** Groups sizes by the master's family code, in the order families first appear. */
export function groupFamilies(products: Product[]): ProductFamily[] {
  const groups = new Map<string, Product[]>();
  for (const product of products) {
    const key = product.familyId || product.sku;
    const group = groups.get(key);
    if (group) group.push(product);
    else groups.set(key, [product]);
  }
  return Array.from(groups, ([id, group]) => {
    const unranked = group.every(p => !p.sizeRank && packRank(p.packSize) !== undefined);
    const rank = (p: Product) => unranked ? packRank(p.packSize)! : p.sizeRank;
    const sizes = [...group].sort((a, b) => rank(a) - rank(b));
    return {
      id,
      brandId: sizes[0].brandId,
      categoryId: sizes[0].categoryId,
      sizes,
      defaultSku: openingSize(sizes).sku,
      bestSeller: sizes.some(size => size.bestSeller),
    };
  });
}
