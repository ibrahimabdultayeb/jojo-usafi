import type { Product } from "./types";

export const SKU_BATCH = 24;
export const SEARCH_BATCH = 96;

// Always project explicitly, including nested objects. Never spread a DB row,
// its guidance or import metadata into a public response.
export function shelfPack(p: Product) {
  const { sku, slug, brandId, categoryId, familyId, family, variant, packSize, sizeRank,
    price, stockQty, inStock, bestSeller, lowStock, packType, tone } = p;
  const image = p.image && { src: p.image.src, width: p.image.width, height: p.image.height };
  return {
    sku, slug, brandId, categoryId, familyId, family, variant, packSize, sizeRank,
    price, stockQty, inStock, bestSeller, lowStock, packType, tone, image,
    badges: p.badges.map(({ kind, label }) => ({ kind, label })),
    description: p.description || undefined,
    descriptions: p.descriptions && { en: p.descriptions.en, sw: p.descriptions.sw },
  };
}

export type ShelfPack = ReturnType<typeof shelfPack>;
export type ShelfPage = { products: ShelfPack[]; more: boolean };

// Older presentation components take Product. No private facts are needed.
export function displayProduct(pack: ShelfPack): Product {
  return {
    ...pack, id: pack.sku, description: pack.description ?? "",
    image: pack.image && { ...pack.image, source: "" },
    supplierId: "", offerPrice: null, ean: null, itf14: null, lowStockThreshold: 0,
    featured: false, flags: [], publishable: true,
  };
}
