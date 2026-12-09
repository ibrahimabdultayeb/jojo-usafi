import { effectivePriceTzs } from "@/lib/domain/money";

export interface ResolvedPrice {
  payable: number;
  base: number;
  onOffer: boolean;
}

/**
 * SQL rule: coalesce(p.offer_price_tzs, p.price_tzs).
 * The schema has NO offer start/end timestamps or active flag. A non-null
 * offer is payable until it is cleared. Availability never changes the price.
 * Delegate to the existing money resolver, including the SQL CHECK constraints;
 * invalid facts throw instead of silently guessing a replacement price.
 */
export function resolvePayablePrice(basePriceTzs: number, offerPriceTzs?: number | null): ResolvedPrice {
  const result = effectivePriceTzs(basePriceTzs, offerPriceTzs ?? null);
  if (!result.ok) throw new Error(result.message);
  return { payable: result.value, base: basePriceTzs, onOffer: offerPriceTzs != null };
}

export interface ProductPricingFields {
  payablePriceTzs: number;
  basePriceTzs: number;
  onOffer: boolean;
  availability: "https://schema.org/InStock" | "https://schema.org/OutOfStock";
}

function offerFields(price: ResolvedPrice, inStock: boolean): ProductPricingFields {
  return {
    payablePriceTzs: price.payable,
    basePriceTzs: price.base,
    onOffer: price.onOffer,
    availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
  };
}

/** Spread into the existing public catalogue mapping; price drives cards/cart. */
export function cataloguePriceFields(row: {
  price_tzs: number | null;
  offer_price_tzs: number | null;
  in_stock: boolean | null;
}): ProductPricingFields & { price: number } {
  if (row.price_tzs === null || row.in_stock === null) {
    throw new Error("Catalogue price or availability is missing.");
  }
  const price = resolvePayablePrice(row.price_tzs, row.offer_price_tzs);
  return { price: price.payable, ...offerFields(price, row.in_stock) };
}

/**
 * Typed SEO hook for current Product callers, without changing Content's types.
 * Mapped products carry basePriceTzs; older base-priced Product fixtures may
 * omit it. Pass the whole product, not a lossy pick of just price/offerPrice.
 */
export function productOfferFields(product: {
  price: number;
  offerPrice: number | null;
  inStock: boolean;
  basePriceTzs?: number;
}): ProductPricingFields {
  return offerFields(
    resolvePayablePrice(product.basePriceTzs ?? product.price, product.offerPrice),
    product.inStock,
  );
}
