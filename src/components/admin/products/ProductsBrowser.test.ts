import { expect, it, vi } from "vitest";
import type { AdminProduct } from "@/lib/admin/model";
import { FILTERS, productFilter, matchesFilter } from "./productFilters";
import { useListFilter } from "../useListFilter";

const query = vi.hoisted(() => ({ current: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(query.current) }));

it("selects Missing image and restricts the count when URL and initial filter differ", () => {
  const products = [{ sku: "A" }, { sku: "B", image: { src: "/fixture.jpg" } }] as AdminProduct[];
  query.current = "filter=missing-image";
  const [value] = useListFilter("filter", "all");
  const filter = productFilter(value);
  expect(FILTERS.find(item => item.key === filter)?.label).toBe("Missing image");
  expect(products.filter(p => matchesFilter(p, filter)).map(p => p.sku)).toEqual(["A"]);
  query.current = "";
  expect(useListFilter("filter", "missing-image")[0]).toBe("all");
  expect(productFilter("unknown")).toBe("all");
});

it("removes a stale filter on All and preserves unrelated URL parameters", () => {
  const pushState = vi.fn();
  vi.stubGlobal("window", { location: { href: "https://example.test/admin/products?filter=missing-image&lang=sw" }, history: { pushState } });
  try {
    const [, select] = useListFilter("filter");
    select("all");
    expect(pushState).toHaveBeenCalledWith(null, "", "https://example.test/admin/products?lang=sw");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("restricts missing costs to verified product IDs", () => {
  const item = { id: "a" } as AdminProduct;
  expect(matchesFilter(item, productFilter("missing-cost"), new Set(["a"]))).toBe(true);
  expect(matchesFilter(item, "missing-cost", new Set(["b"]))).toBe(false);
  expect(matchesFilter(item, "missing-cost")).toBe(false);
});
