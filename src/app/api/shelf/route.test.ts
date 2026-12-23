import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCatalogue } from "@/lib/catalogue/queries";
import raw from "@/lib/catalogue/generated/catalogue.json";
import type { Catalogue } from "@/lib/catalogue/types";
import { SKU_BATCH } from "@/lib/catalogue/shelf";
import { GET } from "./route";

vi.mock("@/lib/catalogue/queries", () => ({ getCatalogue: vi.fn() }));

const catalogue = raw as Catalogue;
const published = catalogue.products.filter(p => p.publishable);
const hidden = catalogue.products.find(p => !p.publishable)!;
const visible = published[0];
const request = (query: string, etag?: string) => GET(new Request("http://localhost/api/shelf?" + query,
  { headers: etag ? { "If-None-Match": etag } : undefined }));
const packs = (keys: string[]) => "mode=packs&sku=" + keys.join("&sku=");
const control = "public, max-age=0, must-revalidate";

beforeEach(() => { vi.mocked(getCatalogue).mockReset().mockResolvedValue(catalogue); });

describe("public shelf GET", () => {
  it("rejects oversized, repeated and unknown input before any catalogue work", async () => {
    for (const query of [
      "mode=shop" + "&brand=".concat("a".repeat(80)).repeat(25),
      "mode=shop" + "&brand=a".repeat(32),
      "mode=search&offset=0&offset=0", "mode=search&%6Dode=search",
      "mode=shop&q=a&q=b", "mode=shop&q=%00", "mode=shop&sort=name&sort=featured",
      "mode=shop&category=a&category=b", "mode=unlisted", "mode=shop&internal=1",
      "mode=packs&sku=AB&publishable=false", "mode=suggestions&sku=AB&extra=x",
      "mode=search&sku=AA", "mode=search&offset=" + "9".repeat(5000),
      packs(["A".repeat(49)]), packs(published.slice(0, SKU_BATCH + 1).map(p => p.sku)),
      packs(Array(SKU_BATCH + 1).fill(visible.sku)),
      "mode=suggestions" + "&sku=AB".repeat(500),
    ]) {
      const response = await request(query);
      expect(response.status, query.slice(0, 70)).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
    }
    expect(getCatalogue).not.toHaveBeenCalled();
  });

  it("accepts one full batch, preserves order and deduplicates repeated SKUs", async () => {
    const ids = published.slice(0, SKU_BATCH).map(p => p.sku).reverse();
    expect(ids).toHaveLength(SKU_BATCH);
    for (const keys of [ids, [visible.sku, visible.sku]]) {
      const response = await request(packs(keys));
      expect(response.status).toBe(200);
      expect((await response.json()).products.map((p: { sku: string }) => p.sku)).toEqual([...new Set(keys)]);
    }
  });

  it("keeps unpublished and unrequested products out of every mode", async () => {
    const allowed = new Set(published.map(p => p.sku));
    const source = published.find(p => p.slug.startsWith("quack"))!;
    const query = packs([hidden.sku, visible.sku, "ZZ-MISSING"]);
    const inputs = [query, "mode=search", "mode=shop", "mode=suggestions&sku=" + source.sku];
    for (const input of inputs) {
      const response = await request(input);
      expect(response.status).toBe(200);
      const { products } = await response.json();
      expect(products.length).toBeGreaterThan(0);
      for (const product of products) expect(allowed.has(product.sku)).toBe(true);
      if (input === query) expect(products.map((p: { sku: string }) => p.sku)).toEqual([visible.sku]);
      expect(JSON.stringify(products)).not.toMatch(/"(supplierId|offerPrice|lowStockThreshold|source|flags|publishable)":/);
    }
    const suggestions = await request("mode=suggestions&sku=" + hidden.sku);
    expect(await suggestions.json()).toEqual({ products: [], more: false });
  });

  it("checks the current tagged catalogue even on conditional reads", async () => {
    const query = packs([visible.sku]);
    const first = await request(query);
    expect(first.headers.get("cache-control")).toBe(control);
    const tag = first.headers.get("etag")!;
    expect(tag).toBeTruthy();
    const same = await request(query, tag);
    expect(same.status).toBe(304);
    expect(same.headers.get("cache-control")).toBe(control);
    expect(await same.text()).toBe("");
    const changed = { ...visible, price: visible.price + 1, stockQty: 0, inStock: false };
    vi.mocked(getCatalogue).mockResolvedValueOnce({ ...catalogue, products: [changed] });
    const fresh = await request(query, tag);
    expect(fresh.status).toBe(200);
    expect(fresh.headers.get("etag")).not.toBe(tag);
    expect(await fresh.json()).toMatchObject({ products: [{ price: changed.price, stockQty: 0, inStock: false }] });
    vi.mocked(getCatalogue).mockResolvedValueOnce({ ...catalogue, products: [{ ...visible, publishable: false }] });
    const withdrawn = await request(query, tag);
    expect(withdrawn.status).toBe(200);
    expect(await withdrawn.json()).toEqual({ products: [], more: false });
    vi.mocked(getCatalogue).mockRejectedValueOnce(new Error("unavailable"));
    const failure = await request(query, tag);
    expect(failure.status).toBe(503);
    expect(failure.headers.get("cache-control")).toBe("no-store");
  });
});
