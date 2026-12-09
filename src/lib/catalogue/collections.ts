import type { Brand, Product } from "./types";

/**
 * Shopping collections that are not catalogue categories.
 *
 * KITCHEN is defined by brand, not by category: the Product Master has no
 * kitchen category, and the approved showroom groups these brands as the
 * dishwashing & degreasing collection. The list is the one ShopView has always
 * filtered by — moved here unchanged so the homepage tile, the footer link and
 * the Shop page agree. It is pure, so it is proved without a database.
 *
 * THE RULE: Kitchen is advertised only when at least one PUBLIC product (one
 * the storefront catalogue actually returns) belongs to a kitchen brand. A
 * brand row with nothing on the shelf does not count.
 */
export const KITCHEN_BRAND_SLUGS: readonly string[] = ["chap-chap", "greez-off", "multix"];

interface CollectionSource {
  readonly products: readonly Product[];
  readonly brands: readonly Pick<Brand, "id" | "slug">[];
}

function kitchenBrandIds(brands: CollectionSource["brands"]): Set<string> {
  return new Set(brands.filter((brand) => KITCHEN_BRAND_SLUGS.includes(brand.slug)).map((brand) => brand.id));
}

/** The products in the Kitchen collection, in the order given. */
export function kitchenProducts<T extends Pick<Product, "brandId">>(
  products: readonly T[],
  brands: CollectionSource["brands"],
): T[] {
  const ids = kitchenBrandIds(brands);
  return products.filter((product) => ids.has(product.brandId));
}

/** True when the Kitchen collection has at least one visible product. */
export function hasKitchenCollection({ products, brands }: CollectionSource): boolean {
  const ids = kitchenBrandIds(brands);
  return products.some((product) => ids.has(product.brandId));
}
