import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { KITCHEN_BRAND_SLUGS, hasKitchenCollection, kitchenProducts } from "./collections";
import type { Brand, Product } from "./types";

/**
 * Kitchen is advertised only when it has something to sell (audit C3).
 *
 * Driven by the CONTENT-01 fixtures (TEST DATA, docs/qa/CONTENT-01/fixtures),
 * built exactly as fixtures.md describes: product = { ...productDefaults, ...entry }.
 */

interface FixtureCase {
  id: string;
  products: string[];
  brandsOverride?: unknown;
}

const fixture = JSON.parse(
  readFileSync(new URL("../../../docs/qa/CONTENT-01/fixtures/catalogues.json", import.meta.url), "utf8"),
);

const groups: Record<string, Partial<Product>[]> = {
  curatedProducts: fixture.curatedProducts,
  nonCuratedProducts: fixture.nonCuratedProducts,
  surfexProduct: [fixture.surfexProduct],
};

function productsFor(spec: string[]): Product[] {
  return spec.flatMap((entry) => {
    const [group, selection = "*"] = entry.split(":");
    const rows = groups[group];
    if (!rows) throw new Error(`unknown fixture group ${group}`);
    const wanted = selection === "*" ? null : new Set(selection.split(","));
    return rows
      .filter((row) => !wanted || wanted.has(row.sku!))
      .map((row) => ({ ...fixture.productDefaults, ...row }) as Product);
  });
}

const kitchenSlugs = new Set(KITCHEN_BRAND_SLUGS);
const referenceBrands: Brand[] = fixture.reference.brands;

function brandsFor(testCase: FixtureCase): Brand[] {
  if (Array.isArray(testCase.brandsOverride)) return testCase.brandsOverride as Brand[];
  // C-07: "reference.brands minus multix, chap-chap, greez-off".
  if (typeof testCase.brandsOverride === "string") {
    return referenceBrands.filter((brand) => !kitchenSlugs.has(brand.slug));
  }
  return referenceBrands;
}

const caseById = (id: string): FixtureCase => fixture.cases.find((c: FixtureCase) => c.id === id);
const catalogueFor = (id: string) => {
  const testCase = caseById(id);
  return { products: productsFor(testCase.products), brands: brandsFor(testCase) };
};

describe("Kitchen collection availability", () => {
  it("C-01: present when kitchen-brand products are public (Multix, Chap Chap)", () => {
    const catalogue = catalogueFor("C-01");
    expect(hasKitchenCollection(catalogue)).toBe(true);
    expect(kitchenProducts(catalogue.products, catalogue.brands).map((p) => p.sku)).toEqual(["EP01-A02", "EP02-B06"]);
  });

  it("C-04: present alongside non-curated products, which do not join it", () => {
    const catalogue = catalogueFor("C-04");
    expect(hasKitchenCollection(catalogue)).toBe(true);
    expect(kitchenProducts(catalogue.products, catalogue.brands).every((p) => p.sku.startsWith("EP0"))).toBe(true);
  });

  it("C-07: absent when no public product belongs to a kitchen brand", () => {
    const catalogue = catalogueFor("C-07");
    expect(hasKitchenCollection(catalogue)).toBe(false);
    expect(kitchenProducts(catalogue.products, catalogue.brands)).toEqual([]);
  });

  it("C-08: absent in an empty catalogue", () => {
    const catalogue = catalogueFor("C-08");
    expect(catalogue.products).toEqual([]);
    expect(hasKitchenCollection(catalogue)).toBe(false);
  });

  it("a kitchen brand with nothing on the shelf does not count", () => {
    // C-07's products, but with every reference brand still listed.
    const products = productsFor(caseById("C-07").products);
    expect(hasKitchenCollection({ products, brands: referenceBrands })).toBe(false);
  });

  it("keeps the input order and works on any filtered list (ShopView passes its current list)", () => {
    const { products, brands } = catalogueFor("C-01");
    const reversed = [...products].reverse();
    expect(kitchenProducts(reversed, brands).map((p) => p.sku)).toEqual(["EP02-B06", "EP01-A02"]);
  });

  it("is the same three brands ShopView filtered by before CONTENT-02", () => {
    expect([...KITCHEN_BRAND_SLUGS].sort()).toEqual(["chap-chap", "greez-off", "multix"]);
  });
});
