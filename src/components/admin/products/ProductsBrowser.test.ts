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

it("enables No cost price only for a permitted list and matches missing SKUs", () => {
  expect(productFilter("no-cost")).toBe("all");
  expect(productFilter("no-cost", true)).toBe("no-cost");
  expect(productFilter("missing-cost")).toBe("all");
  expect(productFilter("missing-cost", true)).toBe("no-cost");
  const missing = new Set(["A"]);
  expect(matchesFilter({ sku: "A" } as AdminProduct, "no-cost", missing)).toBe(true);
  expect(matchesFilter({ sku: "B" } as AdminProduct, "no-cost", missing)).toBe(false);
});
