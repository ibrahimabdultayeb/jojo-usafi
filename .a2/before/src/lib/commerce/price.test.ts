import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cataloguePriceFields, productOfferFields, resolvePayablePrice } from "./price";

describe("payable price mirrors PostgreSQL", () => {
  it.each([
    { label: "base only", base: 10000, offer: null, payable: 10000, onOffer: false },
    { label: "offer present", base: 10000, offer: 8000, payable: 8000, onOffer: true },
    { label: "offer cleared / inactive in this schema", base: 10000, offer: null, payable: 10000, onOffer: false },
    { label: "zero offer is valid, not missing", base: 10000, offer: 0, payable: 0, onOffer: true },
    { label: "zero base", base: 0, offer: null, payable: 0, onOffer: false },
  ])("$label", ({ base, offer, payable, onOffer }) => {
    // SQL rule verbatim: coalesce(p.offer_price_tzs, p.price_tzs)
    expect(resolvePayablePrice(base, offer)).toEqual({ payable, base, onOffer });
    expect(payable).toBe(offer ?? base);
  });
  it("treats an omitted optional offer as absent", () => {
    expect(resolvePayablePrice(10000)).toEqual({ payable: 10000, base: 10000, onOffer: false });
  });
  it.each([
    [-1, null], [1.5, null], [NaN, null], [Infinity, null], [2147483648, null],
    [10000, -1], [10000, 8000.5], [10000, 10000], [10000, 11000],
  ])("rejects invalid database facts (%s, %s) instead of repairing prices", (base, offer) => {
    expect(() => resolvePayablePrice(base!, offer)).toThrow();
  });
  it("matches the quoted and shelf SQL expressions without adding offer dates or flags", () => {
    const commerce = readFileSync("supabase/migrations/20260909140000_commerce.sql", "utf8");
    const shelf = readFileSync("supabase/migrations/20260909090700_views_and_rls.sql", "utf8");
    const catalogue = readFileSync("supabase/migrations/20260909090100_catalogue.sql", "utf8");
    expect(commerce).toMatch(/'unit_price',\s+coalesce\(p\.offer_price_tzs, p\.price_tzs\)/);
    expect(commerce).toMatch(/'line_total',\s+coalesce\(p\.offer_price_tzs, p\.price_tzs\) \* w\.quantity/);
    expect(shelf).toContain("coalesce(p.offer_price_tzs, p.price_tzs) as effective_price_tzs");
    expect(catalogue).toContain("check (offer_price_tzs is null or offer_price_tzs < price_tzs)");
  });
});

describe("catalogue and SEO adapters share the resolver", () => {
  it.each([true, false])("keeps offer price independent of availability: in_stock=%s", inStock => {
    const fields = cataloguePriceFields({ price_tzs: 10000, offer_price_tzs: 8000, in_stock: inStock });
    expect(fields).toEqual({
      price: 8000, payablePriceTzs: 8000, basePriceTzs: 10000, onOffer: true,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    });
    const seo = productOfferFields({ ...fields, offerPrice: 8000, inStock });
    expect(seo.payablePriceTzs).toBe(fields.price);
    expect(seo.basePriceTzs).toBe(10000);
    expect(seo.availability).toBe(fields.availability);
  });
  it("supports old base-priced catalogue fixtures without mutating them", () => {
    const product = { price: 10000, offerPrice: 8000, inStock: true };
    expect(productOfferFields(product)).toMatchObject({ payablePriceTzs: 8000, basePriceTzs: 10000 });
    expect(product.price).toBe(10000);
  });
  it("rejects missing authoritative price or availability instead of fabricating zero", () => {
    expect(() => cataloguePriceFields({ price_tzs: null, offer_price_tzs: null, in_stock: true })).toThrow();
    expect(() => cataloguePriceFields({ price_tzs: 10000, offer_price_tzs: null, in_stock: null })).toThrow();
  });
});
