import { describe, expect, it } from "vitest";
import type { AnalyticsReports } from "./analytics";
import { FLAGS, OPPORTUNITY_RULES, flagsOf, opportunities, shopAddRate, type OpportunityProduct } from "./product-opportunities";
import { journeyHref, parseProductTab } from "./journey";
import { parseOverviewRange } from "./dashboard-range";

describe("?products= in the address (S16 polish)", () => {
  const range = parseOverviewRange({ range: "today" });
  it("opens Opportunities only for exactly that value; anything else is Top products", () => {
    expect(parseProductTab({ products: "opportunities" })).toBe("opportunities");
    for (const value of [undefined, "", "rankings", "Opportunities", "opps", ["opportunities"]]) {
      expect(parseProductTab({ products: value })).toBe("rankings");
    }
  });
  it("writes the tab beside the filters and the split, and leaves the default out", () => {
    expect(journeyHref(range, "en", { products: "rankings" })).not.toContain("products=");
    const href = new URL(journeyHref(range, "en", { device: "mobile", split: "device", products: "opportunities" }), "http://x");
    expect([href.searchParams.get("products"), href.searchParams.get("split"), href.searchParams.get("device")])
      .toEqual(["opportunities", "device", "mobile"]);
  });
});

type Report = AnalyticsReports["jojo_analytics_product_opportunities"];
let n = 0;
const product = (over: Partial<OpportunityProduct> = {}): OpportunityProduct => ({
  product_id: `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`, sku: "SKU-" + n, name: "Product " + n,
  viewed: 0, viewed_added: 0, adds: 0, removals: 0, units: 0, available: 10, views_7d: 0, views_today: 0, ...over,
});
const report = (products: OpportunityProduct[]): Report => ({
  tracking_since: "2026-12-19T00:00:00+03:00", retained_from: "2025-11-21T00:00:00+03:00", refreshed_at: "2026-12-21T12:00:00+03:00",
  from: "2026-12-21T00:00:00+03:00", to: "2026-12-22T00:00:00+03:00", time_zone: "Africa/Dar_es_Salaam", exclusions: [],
  clean_from: "2026-12-20T00:00:00+03:00", products,
});
// A shop add rate of exactly 40%: 100 viewing sessions, 40 of them added.
const SHOP = { viewed: 100, added: 40 };

describe("the plan's thresholds (F12, S16)", () => {
  it("states them exactly as the plan does", () => {
    expect(OPPORTUNITY_RULES).toEqual({
      rarelyAdded: { minViewed: 30, belowShopPercent: 50 },
      outOfStock: { maxAvailable: 0, minViewsWeek: 10, minViewsToday: 3 },
      removed: { minRemovals: 5, ofAddsPercent: 30 },
    });
    expect(FLAGS).toEqual(["outOfStock", "rarelyAdded", "removed"]);
  });

  describe("viewed often, rarely added", () => {
    it("needs 30 viewing sessions: 29 says nothing, even with no adds at all", () => {
      expect(flagsOf(product({ viewed: 29, viewed_added: 0 }), SHOP)).toEqual([]);
      expect(flagsOf(product({ viewed: 30, viewed_added: 0 }), SHOP)).toEqual(["rarelyAdded"]);
    });
    it("flags only an add rate BELOW half the shop's (40% → below 20%)", () => {
      expect(flagsOf(product({ viewed: 30, viewed_added: 6 }), SHOP)).toEqual([]); // exactly 20%
      expect(flagsOf(product({ viewed: 30, viewed_added: 5 }), SHOP)).toEqual(["rarelyAdded"]); // 16.7%
      expect(flagsOf(product({ viewed: 200, viewed_added: 39 }), SHOP)).toEqual(["rarelyAdded"]); // 19.5%
      expect(flagsOf(product({ viewed: 200, viewed_added: 40 }), SHOP)).toEqual([]); // 20%
    });
    it("says nothing when the shop has no add rate to compare with", () => {
      expect(flagsOf(product({ viewed: 40, viewed_added: 0 }), { viewed: 0, added: 0 })).toEqual([]);
      expect(flagsOf(product({ viewed: 40, viewed_added: 0 }), { viewed: 40, added: 0 })).toEqual([]); // half of 0%
    });
    it("catches the plan's own example: Car Wash Shampoo, 167 views and 0 adds", () => {
      const car = product({ sku: "EP16-A02", viewed: 167, viewed_added: 0 });
      const detergent = product({ sku: "EP01-C06", viewed: 658, viewed_added: 226 });
      expect(opportunities(report([car, detergent])).rows.map(r => [r.sku, r.flags])).toEqual([["EP16-A02", ["rarelyAdded"]]]);
    });
  });

  describe("out of stock while viewed (as the Overview alert)", () => {
    it("needs nothing available: 1 left says nothing, 0 or less is flagged", () => {
      expect(flagsOf(product({ available: 1, views_7d: 50 }), SHOP)).toEqual([]);
      expect(flagsOf(product({ available: 0, views_7d: 10 }), SHOP)).toEqual(["outOfStock"]);
      expect(flagsOf(product({ available: -2, views_7d: 10 }), SHOP)).toEqual(["outOfStock"]);
    });
    it("needs 10 views in 7 days, or 3 today", () => {
      expect(flagsOf(product({ available: 0, views_7d: 9, views_today: 2 }), SHOP)).toEqual([]);
      expect(flagsOf(product({ available: 0, views_7d: 9, views_today: 3 }), SHOP)).toEqual(["outOfStock"]);
      expect(flagsOf(product({ available: 0, views_7d: 3, views_today: 3 }), SHOP)).toEqual(["outOfStock"]);
    });
    it("says nothing about a product with no stock record", () => {
      expect(flagsOf(product({ available: null, views_7d: 99, views_today: 9 }), SHOP)).toEqual([]);
    });
  });

  describe("often removed from cart", () => {
    it("needs 5 removals: 4 says nothing, even with no adds", () => {
      expect(flagsOf(product({ removals: 4, adds: 0 }), SHOP)).toEqual([]);
      expect(flagsOf(product({ removals: 5, adds: 0 }), SHOP)).toEqual(["removed"]);
    });
    it("needs removals of at least 30% of adds, exactly at the boundary too", () => {
      expect(flagsOf(product({ removals: 6, adds: 20 }), SHOP)).toEqual(["removed"]); // exactly 30%
      expect(flagsOf(product({ removals: 6, adds: 21 }), SHOP)).toEqual([]); // 28.6%
      expect(flagsOf(product({ removals: 5, adds: 16 }), SHOP)).toEqual(["removed"]); // 31.3%
      expect(flagsOf(product({ removals: 5, adds: 17 }), SHOP)).toEqual([]); // 29.4%
    });
  });

  it("can carry several flags, most urgent first", () => {
    expect(flagsOf(product({ available: 0, views_7d: 12, viewed: 30, viewed_added: 0, removals: 5, adds: 5 }), SHOP))
      .toEqual(["outOfStock", "rarelyAdded", "removed"]);
  });
});

describe("the shop's add rate and the list", () => {
  it("pools every product's viewing sessions, and shows a percentage only under §3.2", () => {
    expect(shopAddRate([product({ viewed: 20, viewed_added: 6 }), product({ viewed: 10, viewed_added: 3 })]))
      .toEqual({ viewed: 30, added: 9, rate: { ok: true, rate: 0.3 } });
    expect(shopAddRate([product({ viewed: 20, viewed_added: 6 })]).rate).toMatchObject({ ok: false, reason: "sessions" });
    expect(shopAddRate([]).rate).toMatchObject({ ok: false, count: 0 });
  });

  it("lists only flagged products: out of stock first, then the most viewed", () => {
    const quiet = product({ viewed: 300, viewed_added: 120 });
    const rarely = product({ sku: "R", viewed: 90, viewed_added: 2 });
    const removed = product({ sku: "M", viewed: 40, viewed_added: 16, removals: 9, adds: 20 });
    const empty = product({ sku: "O", available: 0, views_7d: 15 });
    const small = product({ sku: "S", viewed: 12, viewed_added: 0, removals: 2, adds: 3, available: 0, views_7d: 4 });
    const { shop, rows } = opportunities(report([quiet, rarely, removed, empty, small]));
    expect(shop).toMatchObject({ viewed: 442, added: 138 });
    expect(rows.map(r => r.sku)).toEqual(["O", "R", "M"]);
    expect(rows.every(r => r.flags.length > 0)).toBe(true);
  });

  it("returns an empty list when nothing reaches a threshold", () => {
    expect(opportunities(report([product({ viewed: 25, removals: 4, available: 0, views_7d: 9 })])).rows).toEqual([]);
  });
});
