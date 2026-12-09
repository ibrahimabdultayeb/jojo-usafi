import { describe, expect, it, vi } from "vitest";
import { getCatalogue } from "@/lib/catalogue/queries";
import { productOfferFields } from "./price";

const fixture = vi.hoisted(() => ({ offer: null as number | null, stock: 5 }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/supabase/public", () => ({
  publicStorageUrl: () => "https://fixture.invalid/image.webp",
  getPublicSupabase: () => ({
    from: (table: string) => {
      const data = table === "product_shelf" ? [{
        id: "fixture-product", sku: "ZZ-CAT01", slug: "zz-cat01",
        brand_id: "fixture-brand", category_id: "fixture-category", family_id: "fixture-family",
        display_name: "CAT-01 isolated fixture", price_tzs: 10000, offer_price_tzs: fixture.offer,
        available: fixture.stock, in_stock: fixture.stock > 0, image_path: null,
      }] : table === "brands" ? [{
        id: "fixture-brand", slug: "fixture-brand", name: "Fixture brand",
      }] : [{ id: "fixture-category", slug: "fixture-category", name: "Fixture category" }];
      const result = Promise.resolve({ data, error: null });
      const query = {
        select: () => query, eq: () => query, order: () => query,
        then: result.then.bind(result),
      };
      return query;
    },
  }),
}));

describe("actual catalogue mapping feeds storefront/cart and SEO one price", () => {
  it.each([
    { label: "base", offer: null, stock: 5, expected: 10000 },
    { label: "offer", offer: 8000, stock: 5, expected: 8000 },
    { label: "cleared offer", offer: null, stock: 5, expected: 10000 },
    { label: "sold out with offer", offer: 8000, stock: 0, expected: 8000 },
    { label: "zero-valued offer", offer: 0, stock: 5, expected: 0 },
  ])("$label", async ({ offer, stock, expected }) => {
    fixture.offer = offer;
    fixture.stock = stock;
    const catalogue = await getCatalogue();
    expect(catalogue.products).toHaveLength(1);
    const product = catalogue.products[0];
    // Cards/detail/cart all consume Product.price; cart.tsx multiplies it by quantity.
    expect(product.price).toBe(expected);
    expect(product.price * 2).toBe(expected * 2);
    expect(product.offerPrice).toBe(offer);
    expect(product).toMatchObject({ payablePriceTzs: expected, basePriceTzs: 10000 });
    const seo = productOfferFields(product);
    expect(seo.payablePriceTzs).toBe(product.price);
    expect(seo.basePriceTzs).toBe(10000);
    expect(seo.onOffer).toBe(offer !== null);
    expect(seo.availability).toBe(stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
  });
});
