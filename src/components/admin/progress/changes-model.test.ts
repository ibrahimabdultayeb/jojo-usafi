import { describe, expect, it } from "vitest";
import type { ProgressRow } from "@/lib/admin/progress";
import type { CoverageState, Sample } from "@/lib/admin/progress/index";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import {
  buildChanges, salesSplit, stockOutDays, websiteSplit,
  type ActivityRecord, type Category, type ChangesInput, type SaleLine,
} from "./changes-model";

/*
 * Slice S10 (analytics plan F7): explain a week's movement using only parts with
 * enough data by the S1 rules, and say "at the same time", never "because".
 */

type Week = {
  trading?: CoverageState; web?: CoverageState; sales?: [tzs: number, orders: number];
  conversion?: [orders: number, visits: number]; stockOut?: number;
};
const NOW = "2026-12-21T10:00:00+03:00";

/** Just the parts of S2's weekly row that "What changed" reads. */
function row(start: string, w: Week = {}): ProgressRow {
  const end = new Date(Date.parse(start + "T00:00:00Z") + 7 * 86_400_000).toISOString().slice(0, 10);
  const cell = (family: "web" | "trading", state: CoverageState) =>
    ({ grain: "week", start, end, family, state, why: "whole", date: null, excludedMinutes: 0 });
  const sample = (s: Sample | null) => ({ cell: cell("trading", w.trading ?? "covered"), sample: s });
  return {
    grain: "week", start, end, hasDemoOrders: false,
    settings: { now: NOW, tradingSince: "2026-11-02", trackingSince: null, webCountsFrom: null, retainedFrom: null, exclusions: [], possibleGapDays: [] },
    coverage: { web: cell("web", w.web ?? "covered"), trading: cell("trading", w.trading ?? "covered") },
    conversion: { cell: cell("web", w.web ?? "covered"), sample: w.conversion ? { kind: "rate", hits: w.conversion[0], total: w.conversion[1] } : null },
    stockOutDays: sample({ kind: "count", value: w.stockOut ?? 0 }),
    money: { productSales: sample(w.sales ? { kind: "moneyTotal", tzs: w.sales[0], n: w.sales[1] } : null) },
  } as unknown as ProgressRow;
}

const line = (week: "now" | "before", productId: string, quantity: number, categoryId: string | null = "c-floor", sales: number | null = quantity * 10_000): SaleLine => ({
  orderId: productId + week + quantity, productId, name: "Product " + productId, categoryId, quantity, sales,
  completedAt: week === "now" ? "2026-12-16T10:00:00+03:00" : "2026-12-09T10:00:00+03:00",
});
const categories: Category[] = [
  { id: "c-floor", slug: "floor-care", name: "Floor care" },
  { id: "c-laundry", slug: "laundry-care", name: "Laundry care" },
];
const input = (over: Partial<ChangesInput> = {}): ChangesInput => ({
  rows: [row("2026-12-07"), row("2026-12-14")], start: "2026-12-14", lines: [], categories,
  activity: [], stock: [], finance: true, ...over,
});

describe("sales break-down: product sales = completed orders × average order", () => {
  it("splits a change into its two parts, with each part's share of the movement", () => {
    const s = salesSplit(row("2026-12-14", { sales: [552_000, 24] }), row("2026-12-07", { sales: [400_000, 20] }))!;
    expect(s.key).toBe("sales");
    expect(s.change).toBeCloseTo(0.38);
    expect(s.parts.map(p => p.key)).toEqual(["orders", "average"]);
    expect(s.parts[0].change).toBeCloseTo(0.2); // 20 → 24 orders
    expect(s.parts[1].change).toBeCloseTo(0.15); // TSh 20,000 → 23,000 a order
    expect(s.parts[0].share).toBeCloseTo(Math.log(1.2) / (Math.log(1.2) + Math.log(1.15)));
    expect(s.parts[0].share + s.parts[1].share).toBeCloseTo(1);
    expect((1 + s.parts[0].change) * (1 + s.parts[1].change)).toBeCloseTo(1 + s.change); // an exact identity
  });

  it("is left out with fewer than 10 completed orders in either week (S1's money rule)", () => {
    expect(salesSplit(row("2026-12-14", { sales: [552_000, 24] }), row("2026-12-07", { sales: [90_000, 9] }))).toBeNull();
  });

  it("is left out when either week was not fully counted", () => {
    expect(salesSplit(row("2026-12-14", { sales: [552_000, 24] }), row("2026-12-07", { sales: [400_000, 20], trading: "partial" }))).toBeNull();
  });
});

describe("website break-down: visits that ended in an order = visits × conversion", () => {
  it("splits the change into visits and conversion", () => {
    const s = websiteSplit(row("2026-12-14", { conversion: [12, 400] }), row("2026-12-07", { conversion: [6, 300] }))!;
    expect(s.change).toBeCloseTo(1); // 6 → 12
    expect(s.parts.map(p => [p.key, Number(p.change.toFixed(3))])).toEqual([["visits", 0.333], ["conversion", 0.5]]);
  });

  it("is left out when S1's rate rule lacks data (under 30 visits)", () => {
    expect(websiteSplit(row("2026-12-14", { conversion: [3, 25] }), row("2026-12-07", { conversion: [6, 300] }))).toBeNull();
  });

  it("is left out for weeks before clean counting", () => {
    expect(websiteSplit(row("2026-12-14", { conversion: [12, 400], web: "beforeClean" }), row("2026-12-07", { conversion: [6, 300] }))).toBeNull();
  });
});

describe("products and categories that moved (S1's count rule)", () => {
  const lines = [
    line("before", "A", 10), line("now", "A", 32), // 10 → 32: beyond normal wobble
    line("before", "B", 25), line("now", "B", 26), // enough data, but normal wobble
    line("before", "C", 2), line("now", "C", 3, "c-laundry"), // too few to judge
  ];

  it("lists only products whose change is real, biggest first, with sales for the Owner", () => {
    const c = buildChanges(input({ lines }));
    expect(c.products.state).toBe("moved");
    expect(c.products.items).toEqual([{
      id: "A", name: "Product A", now: 32, before: 10, direction: "up", sales: { now: 320_000, before: 100_000 },
    }]);
  });

  it("says when nothing moved beyond normal ups and downs, or when there are too few sales", () => {
    expect(buildChanges(input({ lines: lines.filter(l => l.productId === "B") })).products.state).toBe("steady");
    expect(buildChanges(input({ lines: lines.filter(l => l.productId === "C") })).products.state).toBe("tooFew");
  });

  it("needs both weeks fully counted", () => {
    const c = buildChanges(input({ lines, rows: [row("2026-12-07", { trading: "notTrading" }), row("2026-12-14")] }));
    expect([c.products.state, c.categories.state]).toEqual(["noBase", "noBase"]);
  });

  it("groups by category with the same rule", () => {
    const c = buildChanges(input({ lines }));
    expect(c.categories.items.map(i => [i.slug, i.now, i.before])).toEqual([["floor-care", 58, 37]]);
    expect(c.categories.state).toBe("moved");
  });

  it("gives order staff units only: no money anywhere", () => {
    const staff = lines.map(l => ({ ...l, sales: null }));
    const c = buildChanges(input({
      lines: staff, finance: false, activity: null,
      rows: [row("2026-12-07", { sales: [400_000, 20] }), row("2026-12-14", { sales: [552_000, 24] })],
    }));
    expect(c.splits.map(s => s.key)).not.toContain("sales");
    expect(c.products.items.every(i => i.sales === null)).toBe(true);
    expect(c.activity).toBe(false);
  });
});

describe("at the same time: holidays, the Activity Log and stock-outs", () => {
  const record = (at: string, action: string, fields: string[], after: Record<string, unknown> = {}, subject: string | null = null): ActivityRecord =>
    ({ at, action, fields, after, subject });

  it("names customer-facing changes from the Activity Log, once per thing per day", () => {
    const activity = [
      record("2026-12-15T09:00:00+03:00", "website.publish", ["announcement_en"]),
      record("2026-12-15T10:00:00+03:00", "product.updated", ["price_tzs"], { price_tzs: 9000 }, "Multix 5L"),
      record("2026-12-15T10:05:00+03:00", "product.updated", ["price_tzs"], { price_tzs: 9500 }, "Multix 5L"),
      record("2026-12-16T08:00:00+03:00", "product.updated", ["storefront_visible"], { storefront_visible: false }, "Dish Lime"),
      record("2026-12-17T08:00:00+03:00", "delivery_zone.updated", ["fee_tzs"], { fee_tzs: 3000 }, "Kariakoo"),
      record("2026-12-17T09:00:00+03:00", "delivery_zone.updated", ["active"], { active: true }, "Kariakoo"),
      record("2026-12-18T09:00:00+03:00", "settings.updated", ["announcement_sw"]),
      record("2026-12-18T09:30:00+03:00", "settings.updated", ["logo_media_id"]),
      record("2026-12-09T09:00:00+03:00", "website.publish", []), // the week before: not this week's
    ];
    const items = buildChanges(input({ activity })).sameTime;
    expect(items.map(i => [i.day, i.key, i.values])).toEqual([
      ["2026-12-15", "published", {}],
      ["2026-12-15", "price", { product: "Multix 5L" }],
      ["2026-12-16", "hidden", { product: "Dish Lime" }],
      ["2026-12-17", "zoneFee", { zone: "Kariakoo" }],
      ["2026-12-18", "announcement", {}],
    ]);
  });

  it("dates Activity Log entries in Dar es Salaam time", () => {
    // 22:30 UTC on Sunday 13 Dec is 01:30 on Monday 14 Dec in Dar es Salaam.
    const items = buildChanges(input({ activity: [record("2026-12-13T22:30:00Z", "website.publish", [])] })).sameTime;
    expect(items).toEqual([{ day: "2026-12-14", key: "published", values: {} }]);
  });

  it("adds holidays in the week", () => {
    const c = buildChanges(input({ rows: [row("2026-11-30"), row("2026-12-07")], start: "2026-12-07" }));
    expect(c.sameTime).toEqual([{ day: "2026-12-09", key: "holiday", values: { holiday: "independence" } }]);
  });

  it("leaves the Activity Log out for roles that may not see it", () => {
    const c = buildChanges(input({ activity: null }));
    expect([c.activity, c.sameTime]).toEqual([false, []]);
  });

  it("counts a product's stock-out days exactly as S2 does, in Dar es Salaam days", () => {
    const from = Date.parse("2026-12-14T00:00:00+03:00"), to = Date.parse("2026-12-21T00:00:00+03:00");
    // Out of stock from before the week until Wednesday 10:00: Mon, Tue and Wed.
    const moves = [{ at: "2026-12-10T12:00:00+03:00", available: 0 }, { at: "2026-12-16T10:00:00+03:00", available: 8 }];
    expect(stockOutDays(moves, "2026-12-14", from, to, Date.parse(NOW))).toBe(3);
    // Back in stock at 00:00 Monday: no day counts. Never out of stock: none either.
    expect(stockOutDays([{ at: "2026-12-10T12:00:00+03:00", available: 0 }, { at: "2026-12-14T00:00:00+03:00", available: 4 }],
      "2026-12-14", from, to, Date.parse(NOW))).toBe(0);
    expect(stockOutDays([{ at: "2026-12-10T12:00:00+03:00", available: 5 }], "2026-12-14", from, to, Date.parse(NOW))).toBe(0);
  });

  it("names stock-outs when they add up to the scorecard's total, and otherwise shows only that total", () => {
    const stock = [
      { productId: "A", name: "Dish Lime", moves: [{ at: "2026-12-10T12:00:00+03:00", available: 0 }, { at: "2026-12-16T10:00:00+03:00", available: 8 }] },
      { productId: "B", name: "Multix 5L", moves: [{ at: "2026-12-18T12:00:00+03:00", available: -1 }, { at: "2026-12-18T15:00:00+03:00", available: 6 }] },
    ];
    const named = buildChanges(input({ stock, rows: [row("2026-12-07"), row("2026-12-14", { stockOut: 4 })] })).sameTime;
    expect(named).toEqual([
      { day: null, key: "stockOutMany", values: { product: "Dish Lime", count: 3 } },
      { day: null, key: "stockOutOne", values: { product: "Multix 5L", count: 1 } },
    ]);
    // S2 counted 5 product-days, so the names would disagree with the scorecard: show S2's total alone.
    const total = buildChanges(input({ stock, rows: [row("2026-12-07"), row("2026-12-14", { stockOut: 5 })] })).sameTime;
    expect(total).toEqual([{ day: null, key: "stockOutTotalMany", values: { count: 5 } }]);
    expect(buildChanges(input({ stock: null, rows: [row("2026-12-07"), row("2026-12-14", { stockOut: 1 })] })).sameTime)
      .toEqual([{ day: null, key: "stockOutTotalOne", values: { count: 1 } }]);
  });

  it("shows no stock-outs for a week before trading", () => {
    const c = buildChanges(input({ rows: [row("2026-12-07"), row("2026-12-14", { stockOut: 3, trading: "notTrading" })] }));
    expect(c.sameTime).toEqual([]);
  });
});

describe("wording: at the same time, never because", () => {
  /** Every Progress string, in both languages, as [path, text]. */
  function strings(value: unknown, path: string): [string, string][] {
    if (typeof value === "string") return [[path, value]];
    if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`));
    return [];
  }

  it("no Progress sentence says 'because' or another causal phrase (EN)", () => {
    for (const [path, text] of strings(en.adminProgress, "en.adminProgress")) {
      expect(text, path).not.toMatch(/\bbecause\b|\bdue to\b|\bcaus(e|ed|es|ing)\b|\bled to\b|\bresult(ed)? in\b/i);
    }
  });

  it("no Progress sentence says 'kwa sababu' or another causal phrase (SW)", () => {
    for (const [path, text] of strings(sw.adminProgress, "sw.adminProgress")) {
      expect(text, path).not.toMatch(/kwa sababu|\bsababu\b|kwa kuwa|kutokana na|sababisha/i);
    }
  });

  it("introduces the annotations as happening at the same time", () => {
    expect(en.adminProgress.changes.sameTime).toBe("At the same time");
    expect(sw.adminProgress.changes.sameTime).toBe("Wakati huo huo");
  });
});
