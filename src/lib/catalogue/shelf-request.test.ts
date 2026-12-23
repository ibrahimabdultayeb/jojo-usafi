import { describe, expect, it } from "vitest";
import raw from "./generated/catalogue.json";
import type { Catalogue } from "./types";
import { readShelf, readShelfRequest, shopCounts, shopPacks } from "./shelf-request";
import { displayProduct, SKU_BATCH } from "./shelf";

const catalogue = raw as Catalogue;
const visible = catalogue.products.filter(p => p.publishable);
const hidden = catalogue.products.find(p => !p.publishable)!;
const parse = (q: string) => readShelfRequest(new URLSearchParams(q));

describe("public shelf", () => {
  it.each(["", "mode=packs", "mode=packs&sku=a", "mode=packs&sku=AB&sku=BAD%20SKU",
    "mode=packs" + "&sku=AA".repeat(25), "mode=search&offset=-1", "mode=shop&offset=1000000",
    "mode=search&mode=packs", "mode=shop&q=" + "x".repeat(201), "mode=shop&supplier=1",
    "mode=suggestions&sku=X", "mode=search&fields=cost"])("rejects %s", q => {
    expect(parse(q)).toBeNull();
  });

  it("projects public fields only and never returns hidden products", () => {
    const item = { ...visible[0], cost: 1, staff: "private",
      descriptions: { en: "public", internal: "private" },
      badges: [{ ...visible[0].badges[0], staff: "private" }] };
    const request = parse("mode=packs&sku=" + [hidden.sku, item.sku, item.sku].join("&sku="))!;
    const { products } = readShelf({ ...catalogue, products: [hidden, item] }, request);
    expect(products).toHaveLength(1);
    const pack = products[0];
    expect(JSON.stringify(pack)).not.toMatch(/cost|private|supplierId|lowStockThreshold|source|ean|flags|itf14|offerPrice/);
    expect(displayProduct(pack)).toMatchObject({ sku: item.sku, price: item.price, stockQty: item.stockQty });
    expect(readShelf(catalogue, { mode: "search", offset: 0 }).products.some(p => p.sku === hidden.sku)).toBe(false);
  });

  it("continues in server grid order", () => {
    const sorted = shopPacks({ ...catalogue, products: visible }, { sort: "price-asc" });
    const next = readShelf(catalogue, parse("mode=shop&sort=price-asc&offset=24")!);
    expect(next.products.map(p => p.sku)).toEqual(sorted.slice(SKU_BATCH, 2 * SKU_BATCH).map(p => p.sku));
  });

  it("matches the grid when counting filtered brands and kitchen packs", () => {
    const stock = { ...catalogue, products: visible };
    for (const search of ["", "multix"]) {
      const counts = shopCounts(stock, search);
      for (const [key, group] of Object.entries(counts)) {
        const [field, slug] = key.split(":");
        for (const [brand, count] of Object.entries(group)) {
          const list = shopPacks(stock, { search, brand: [brand], [field]: slug });
          expect(count).toBe(list.length);
        }
      }
    }
  });

  it("limits suggestions and excludes saved families", () => {
    const cart = visible.filter(p => p.slug.startsWith("quack"));
    const { products } = readShelf(catalogue, { mode: "suggestions", skus: cart.map(p => p.sku) });
    expect(products.length).toBeGreaterThan(0);
    expect(products.length).toBeLessThanOrEqual(4);
    expect(products.every(p => p.inStock && !cart.some(line => line.familyId === p.familyId))).toBe(true);
  });
});
