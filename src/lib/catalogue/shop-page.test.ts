import { describe, expect, it } from "vitest";
import { groupFamilies } from "./families";
import { readShopQuery, shopHref, shopParams, type ShopQuery } from "./shop-address";
import { countMatches } from "./shop-facets";
import { shopPage } from "./shop-page";
import type { Brand, Category, Product } from "./types";

const filters = {
  brands: [{ id: "b", slug: "multix", name: "Multix" }, { id: "c", slug: "other", name: "Other" }] as Brand[],
  categories: [{ id: "w", slug: "washroom", name: "Washroom" }, { id: "l", slug: "laundry-care", name: "Laundry" }] as Category[],
};
const size = (familyId: string, fields: Partial<Product> = {}) => ({
  familyId, sku: familyId, family: "Toilet Cleaner", variant: "", packSize: "1L", price: 2, sizeRank: 1,
  brandId: "b", categoryId: "w", inStock: true, bestSeller: false, ...fields,
}) as Product;
const families = groupFamilies([
  size("A"), size("A", { sku: "BIG", price: 9, sizeRank: 5, packSize: "5LT" }),
  size("B", { brandId: "c", price: 4, packSize: "5LT" }),
  size("C", { categoryId: "l", family: "Fabric Softener" }),
  size("C", { categoryId: "l", family: "Fabric Softener", sku: "L", sizeRank: 5, bestSeller: true, inStock: false }),
]);
const run = (query: ShopQuery) => shopPage(families, filters, query);

describe("family pages", () => {
  it("counts each family once in other facets, including Kitchen and zero matches", () => {
    expect(run({ need: "kitchen" }).total).toBe(2);
    expect(run({ category: "washroom", need: "kitchen", brand: ["other"] }).counts).toEqual({
      all: 1, kitchen: 0, brand: { multix: 1, other: 1 }, category: { washroom: 1, "laundry-care": 0 },
    });
    expect(run({ brand: ["other", "multix", "other"] }).total).toBe(3);
    expect(run({ need: "kitchen", brand: ["other"] })).toMatchObject({ total: 0, from: 0, to: 0, pages: 1, page: 1, families: [] });
  });
  it("matches a single size against the combined filters", () => {
    const mixed = groupFamilies([size("X"), size("X", { brandId: "c", categoryId: "l", sku: "Y" })]);
    const { facets } = shopPage(mixed, filters);
    expect(countMatches(facets, "all", ["other", "multix"])).toBe(1);
    expect(countMatches(facets, "category:laundry-care", ["multix"])).toBe(0);
    expect(countMatches(facets, "need:kitchen", [])).toBe(1);
    expect(shopPage(mixed, filters, { category: "laundry-care" }).families[0].defaultSku).toBe("Y");
    expect(shopPage(mixed, filters, { category: "laundry-care", brand: ["multix"] }).total).toBe(0);
  });
  it("opens a synonymous search on its matching pack, sorts that price and keeps all sizes", () => {
    const result = run({ search: "dawa ya choo 5LT", sort: "price-asc" });
    expect(result.families.map(f => f.defaultSku)).toEqual(["B", "BIG"]);
    expect(result.families[1].sizes).toHaveLength(2);
    expect(result.bestSellerEnd).toBeNull();
    expect(run({ search: "BIG" }).families[0].defaultSku).toBe("BIG");
    expect(run({ sort: "price-desc" }).families.map(f => f.defaultSku)).toEqual(["B", "A", "C"]);
    expect(run({ sort: "name" }).families[0].id).toBe("C");
    expect(families[0].defaultSku).toBe("A");
  });
  it("uses the chosen pack for price order but still honours an exact size search", () => {
    const page = shopPage(families, filters, { sort: "price-desc" }, ["BIG", "unknown"]);
    expect(page.families[0].defaultSku).toBe("BIG");
    expect(shopPage(families, filters, { search: "1L" }, ["BIG"]).families.find(f => f.id === "A")?.defaultSku).toBe("A");
  });
  it("ranks the family even when its best seller is unavailable", () => {
    expect(run({})).toMatchObject({ bestSellerCount: 1, bestSellerEnd: 1 });
    expect(run({}).families[0].defaultSku).toBe("C");
  });
  it("slices after ordering and reports a page-relative split or a short final page", () => {
    const list = groupFamilies(Array.from({ length: 26 }, (_, i) => size("id" + i, { bestSeller: i >= 12 })));
    const get = (page: number) => shopPage(list, filters, { page });
    expect(get(1)).toMatchObject({ from: 1, to: 12, bestSellerEnd: 12 });
    expect(get(2)).toMatchObject({ from: 13, to: 24, bestSellerEnd: 2, bestSellerCount: 14 });
    expect(get(99)).toMatchObject({ page: 3, pages: 3, from: 25, to: 26, total: 26, bestSellerEnd: 0 });
    expect(get(99).families.map(f => f.id)).toEqual(["id10", "id11"]);
    expect(JSON.stringify(get(99))).not.toContain("id25");
  });
});

describe("shop addresses", () => {
  const params = shopParams({ brand: ["multix", "other"], q: " 5LT ", page: "3", sort: "featured" });
  const current = readShopQuery(params);
  const href = (change: ShopQuery) => shopHref("/sw/shop", params, current, 12, change);
  it("preserves shared links and omits defaults", () => {
    expect(current).toMatchObject({ brand: ["multix", "other"], search: "5LT", page: 3, perPage: 12 });
    expect(href({ brand: [], search: "" })).toBe("/sw/shop");
    expect(href({ page: 1 })).toBe("/sw/shop?brand=multix&brand=other&q=+5LT+");
    expect(readShopQuery(new URLSearchParams("page=2.5&per=26&sort=typo"), 24))
      .toMatchObject({ page: 1, perPage: 24, sort: "featured" });
  });
  it("resets every filter/sort change and switches Kitchen and category atomically", () => {
    for (const change of [{ search: "x" }, { category: "x" }, { need: "kitchen" }, { brand: [] }, { sort: "name" }] as const)
      expect(href(change)).not.toContain("page=");
    expect(shopHref("/shop", new URLSearchParams("need=kitchen&page=2"), current, 12, { category: "washroom" }))
      .toBe("/shop?category=washroom");
  });
  it("keeps the first family in view when resizing pages in either direction", () => {
    expect(href({ perPage: 24 })).toContain("page=2&per=24");
    expect(shopHref("/shop", new URLSearchParams("page=2&per=48"), { page: 2, perPage: 48 }, 12, { perPage: 12 }))
      .toBe("/shop?page=5");
  });
});
