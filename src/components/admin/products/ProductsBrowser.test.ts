import { expect, it } from "vitest";
import type { AdminProduct } from "@/lib/admin/model";
import { FILTERS, productFilter, matchesFilter } from "./productFilters";
import { parseList, updateList } from "../toolbar/model";

function readFilter(query: string) {
  const options = FILTERS.map(item => ({value:item.key,label:item.label}));
  const state = parseList(new URLSearchParams(query), [{key:"filter",label:"Status",options}], [{value:"catalogue",label:"Catalogue"}]);
  return state.selected.filter[0] ?? "all";
}

it("selects Missing image and restricts the count using the current URL", () => {
  const products = [{ sku: "A" }, { sku: "B", image: { src: "/fixture.jpg" } }] as AdminProduct[];
  const filter = productFilter(readFilter("filter=missing-image"));
  expect(FILTERS.find(item => item.key === filter)?.label).toBe("Missing image");
  expect(products.filter(p => matchesFilter(p, filter)).map(p => p.sku)).toEqual(["A"]);
  expect(readFilter("")).toBe("all");
  expect(productFilter("unknown")).toBe("all");
});

it("removes a stale filter on All and preserves unrelated URL parameters", () => {
  const query = new URLSearchParams("filter=missing-image&lang=sw");
  expect(updateList(query, { filter: [] }).toString()).toBe("lang=sw");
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
