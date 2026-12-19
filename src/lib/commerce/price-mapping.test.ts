import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCatalogue, getGuidance } from "@/lib/catalogue/queries";
import { productOfferFields } from "./price";

const fixture = vi.hoisted(() => ({ offer: null as number | null, stock: 5, contentError: false, content: [] as { product_id: string; locale: string; description: string | null; benefits?: string; directions?: string; safety?: string }[] }));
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
      }] : table === "product_content" ? fixture.content : table === "brands" ? [{
        id: "fixture-brand", slug: "fixture-brand", name: "Fixture brand",
      }] : [{ id: "fixture-category", slug: "fixture-category", name: "Fixture category" }];
      const result = Promise.resolve({ data, error: table === "product_content" && fixture.contentError ? { message: "fixture failure" } : null });
      const query = {
        select: () => query, in: () => query, eq: () => query, order: () => query,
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

beforeEach(() => { fixture.content = []; fixture.contentError = false; });
describe("BE-15 actual public catalogue mapping", () => {
  it("maps descriptions by product and locale without replacing the English product name", async () => {
    fixture.content = [
      { product_id: "fixture-product", locale: "en", description: "English description" },
      { product_id: "fixture-product", locale: "sw", description: "Kiswahili description" },
      { product_id: "other-product", locale: "en", description: "Not this SKU" },
    ];
    const product = (await getCatalogue()).products[0];
    expect(product.descriptions).toEqual({ en: "English description", sw: "Kiswahili description" });
    expect(product.family).toBe("CAT-01 isolated fixture");
    expect(product).not.toHaveProperty("usage_notes");
  });
  it("keeps only populated guidance fields for each product and locale", async () => {
    fixture.content = [
      { product_id: "fixture-product", locale: "en", description: null, benefits: " Verified ", safety: " " },
      { product_id: "fixture-product", locale: "sw", description: null, directions: "Example" },
      { product_id: "other", locale: "en", description: null, safety: "Unrelated" },
    ];
    expect(await getGuidance("fixture-product")).toEqual({ benefits: { en: "Verified" }, directions: { sw: "Example" } });
    expect(await getGuidance("absent")).toEqual({});
  });
  it("missing content remains genuinely empty", async () => {
    expect((await getCatalogue()).products[0].descriptions).toEqual({});
  });
  it("a failed content read rejects instead of pretending descriptions are empty", async () => {
    fixture.contentError = true;
    await expect(getCatalogue()).rejects.toThrow("Could not read product descriptions");
  });
});
