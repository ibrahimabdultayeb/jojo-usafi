import { describe, expect, it } from "vitest";
import type { AdminProduct } from "@/lib/admin/model";
import { statusTags, stockBar, stockLevel, visibilityPatch, withLocalVisibility } from "./productListModel";

const product = {
  id: "p1", sku: "EP01-A02", updatedAt: "2026-12-20T10:00:00.000000+00:00", price: 34000, offerPrice: null,
  visible: true, hidden: false, featured: true, bestSeller: false, lifecycle: "active",
  available: 513, lowStockThreshold: 10, image: { src: "/x.webp", width: 800, height: 800 },
} as AdminProduct;

describe("stock level and bar", () => {
  it("matches the Low stock and Out of stock filters", () => {
    expect(stockLevel(0, 10)).toBe("out");
    expect(stockLevel(-2, 10)).toBe("out");
    expect(stockLevel(10, 10)).toBe("low");
    expect(stockLevel(11, 10)).toBe("ok");
  });
  it("puts the alert tick a quarter along and caps the fill", () => {
    expect(stockBar(5, 10)).toEqual({ fill: 0.125, tick: 0.25 });
    expect(stockBar(513, 10).fill).toBe(1);
    expect(stockBar(-3, 10).fill).toBe(0);
    expect(stockBar(2, 0)).toEqual({ fill: 1, tick: null });
  });
});

describe("status tags", () => {
  it("lists every status a product carries, including No cost price only when permitted", () => {
    const low = { ...product, available: 4, hidden: true, image: null } as AdminProduct;
    expect(statusTags(low)).toEqual(["attention", "low-stock", "hidden", "missing-image"]);
    expect(statusTags(low, new Set(["EP01-A02"]))).toContain("no-cost");
    expect(statusTags(product)).toEqual([]);
  });
});

describe("visibility patch", () => {
  it("re-sends every other field unchanged and flips only visibility", () => {
    expect(visibilityPatch({ ...product, offerPrice: 30000 }, false)).toEqual({
      priceTzs: 34000, offerPriceTzs: 30000, storefrontVisible: false, featured: true, bestSeller: false, lifecycle: "active",
    });
  });
  it("refuses to save without a version or with an unknown lifecycle", () => {
    expect(visibilityPatch({ ...product, updatedAt: undefined }, false)).toBeNull();
    expect(visibilityPatch({ ...product, lifecycle: "draft" }, false)).toBeNull();
    expect(visibilityPatch({ ...product, lifecycle: "archived" }, true)?.lifecycle).toBe("archived");
  });
  it("keeps a saved local change until the server copy is as new", () => {
    const local = { visible: false, updatedAt: "2026-12-20T10:05:00.000000+00:00" };
    expect(withLocalVisibility(product, local)).toMatchObject({ visible: false, hidden: true, updatedAt: local.updatedAt });
    const newer = { ...product, updatedAt: "2026-12-20T10:09:00.000000+00:00" };
    expect(withLocalVisibility(newer, local)).toBe(newer);
    expect(withLocalVisibility(product)).toBe(product);
  });
});
