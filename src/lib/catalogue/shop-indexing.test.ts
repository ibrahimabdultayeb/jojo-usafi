import { expect, it } from "vitest";
import { shopIndexing } from "./shop-indexing";

it("keeps a separate bilingual canonical for each clean page", () => {
  expect(shopIndexing("en", {}, 4, false).robots).toBeUndefined();
  expect(shopIndexing("sw", { page: "1" }, 4, false).alternates.canonical).toBe("/sw/shop");
  const later = shopIndexing("sw", { page: "4" }, 4, false);
  expect(later.alternates.canonical).toBe("/sw/shop?page=4");
  expect(later.alternates.languages["x-default"]).toBe("/shop?page=4");
  expect(later.robots).toBeUndefined();
  expect(shopIndexing("en", {}, 4, true).robots).toEqual({ index: false, follow: false });
});

it("does not index alternative orders, filters, sizes, searches or invalid pages", () => {
  for (const params of [{ page: "05" }, { page: "5" }, { page: ["1", "2"] }, { sort: "name" },
    { per: "12" }, { category: "washroom" }, { need: "kitchen" }, { brand: ["a", "b"] }, { q: "5L" }]) {
    expect(shopIndexing("en", params, 4, false).robots).toEqual({ index: false, follow: true });
  }
});
