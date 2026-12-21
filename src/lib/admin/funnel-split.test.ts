import { describe, expect, it } from "vitest";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import type { AnalyticsReports } from "./analytics";
import { checkoutTotal, exitRows, SPLIT_VALUES, splitRows, splitTotals, UNTAGGED, type Tally } from "./funnel-split";
import { DEFAULT_SPLIT, FUNNEL_SPLITS, journeyHref, parseSplit } from "./journey";
import { parseOverviewRange } from "./dashboard-range";
import { RULES } from "./progress/rules";

type Report = AnalyticsReports["jojo_analytics_funnel_by"];
const meta = {
  tracking_since: "2026-12-19T00:00:00+03:00", retained_from: "2025-11-21T00:00:00+03:00",
  refreshed_at: "2026-12-21T12:00:00+03:00", from: "2026-12-21T00:00:00+03:00", to: "2026-12-22T00:00:00+03:00",
  time_zone: "Africa/Dar_es_Salaam" as const, exclusions: [],
};
/** sessions, viewed, added, checkout, placed, checkout with a cart, abandoned */
const t = (...n: number[]): Tally => ({ sessions: n[0], product_view: n[1], cart_add: n[2], checkout_start: n[3],
  order_placed: n[4], checkout_with_cart: n[5] ?? n[3], abandoned: n[6] ?? n[3] - n[4] });
const report = (groups: Report["groups"], other: Report["other"] = null, exits: Report["exits"] = []): Report =>
  ({ ...meta, dimension: "locale", min_sessions: 30, groups, other, exits });

describe("funnel split rows (S15)", () => {
  it("adds every group and Other back up to the whole funnel", () => {
    const r = report([{ group: "en", ...t(500, 300, 90, 60, 40, 64, 22) }, { group: "sw", ...t(200, 120, 30, 20, 12, 21, 9) }],
      { members: ["tablet"], ...t(7, 4, 1, 1, 0, 1, 1) });
    expect(splitTotals(r)).toEqual(t(707, 424, 121, 81, 52, 86, 32));
    expect(checkoutTotal(r)).toMatchObject({ reached: 86, abandoned: 32, rate: { ok: true } });
    const rows = splitRows(r);
    expect(rows.map(row => row.group)).toEqual(["en", "sw", null]);
    expect(rows.at(-1)).toMatchObject({ members: ["tablet"], sessions: 7 });
  });

  it("measures each step from the step before; product views from all sessions", () => {
    const [row] = splitRows(report([{ group: "en", ...t(500, 300, 90, 60, 40) }]));
    expect(row.cells.map(cell => [cell.step, cell.count, cell.base])).toEqual([
      ["product_view", 300, 500], ["cart_add", 90, 300], ["checkout_start", 60, 90], ["order_placed", 40, 60]]);
    expect(row.cells.map(cell => cell.rate.ok && Math.round(cell.rate.rate * 1000) / 10)).toEqual([60, 30, 66.7, 66.7]);
  });

  it("shows a percentage only with 30 at the step before and 5 on each side (§3.2)", () => {
    expect(RULES.rate).toMatchObject({ minTotal: 30, minExpected: 5 });
    const rate = (base: number, count: number) => splitRows(report([{ group: "en", ...t(base, count, 0, 0, 0) }]))[0].cells[0].rate;
    expect(rate(29, 10)).toEqual({ ok: false, reason: "sessions", count: 29, needed: 30 });
    expect(rate(30, 4)).toEqual({ ok: false, reason: "orders", count: 4, needed: 5 });
    expect(rate(30, 26)).toEqual({ ok: false, reason: "without", count: 4, needed: 5 });
    expect(rate(30, 5)).toEqual({ ok: true, rate: 5 / 30 });
    expect(rate(30, 25)).toEqual({ ok: true, rate: 25 / 30 });
  });

  it("marks one weakest step, only where the group is really lower than everyone else", () => {
    // The plan's example: Kiswahili visitors add to cart as often, but fewer finish checkout.
    const rows = splitRows(report([
      { group: "en", ...t(1200, 820, 254, 198, 141) },
      { group: "sw", ...t(900, 610, 183, 112, 78) },
    ]));
    const weak = rows.map(row => row.cells.filter(cell => cell.weakest).map(cell => cell.step));
    expect(weak).toEqual([[], ["checkout_start"]]);
  });

  it("marks nothing when a gap is within normal wobble or too small to judge", () => {
    const close = splitRows(report([{ group: "en", ...t(400, 200, 60, 40, 30) }, { group: "sw", ...t(400, 200, 56, 38, 28) }]));
    expect(close.flatMap(row => row.cells).some(cell => cell.weakest)).toBe(false);
    const tiny = splitRows(report([{ group: "en", ...t(40, 30, 20, 10, 9) }, { group: "sw", ...t(40, 30, 2, 1, 0) }]));
    expect(tiny.flatMap(row => row.cells).some(cell => cell.weakest)).toBe(false);
  });

  it("never marks Other, which mixes small groups", () => {
    const rows = splitRows(report([{ group: "mobile", ...t(600, 400, 150, 100, 80) }],
      { members: ["tablet", "desktop"], ...t(300, 200, 20, 15, 10) }));
    expect(rows.at(-1)!.group).toBeNull();
    expect(rows.at(-1)!.cells.some(cell => cell.weakest)).toBe(false);
    expect(rows[0].cells.some(cell => cell.weakest)).toBe(false); // mobile is the higher one
  });

  it("gives an abandoned-checkout rate per group only with enough checkouts", () => {
    const rows = splitRows(report([{ group: "en", ...t(500, 300, 90, 60, 40, 64, 22) }, { group: "sw", ...t(200, 120, 30, 20, 12, 21, 9) }]));
    expect(rows[0].checkout).toEqual({ reached: 64, abandoned: 22, rate: { ok: true, rate: 22 / 64 } });
    expect(rows[1].checkout).toEqual({ reached: 21, abandoned: 9, rate: { ok: false, reason: "sessions", count: 21, needed: 30 } });
  });

  it("shares exits out of every session without an order, by the same rule", () => {
    const { total, rows } = exitRows(report([], null, [
      { path: "/", sessions: 38 }, { path: "/product", sessions: 24 }, { path: "/contact", sessions: 4 }, { path: "/checkout", sessions: 2 }]));
    expect(total).toBe(68);
    expect(rows.map(row => [row.path, row.share.ok])).toEqual([["/", true], ["/product", true], ["/contact", false], ["/checkout", false]]);
    expect(exitRows(report([], null, [{ path: "/", sessions: 20 }])).rows[0].share).toMatchObject({ ok: false, reason: "sessions" });
  });

  it("knows every value each split can return, and nothing else", () => {
    expect(SPLIT_VALUES.campaign).toEqual([...CAMPAIGNS, UNTAGGED]);
    expect(SPLIT_VALUES.locale).toEqual(["en", "sw"]);
    expect(Object.keys(SPLIT_VALUES).sort()).toEqual([...FUNNEL_SPLITS].sort());
  });
});

describe("?split= in the address (S15)", () => {
  const range = parseOverviewRange({ range: "today" });
  it("reads only a split on the list; language by default", () => {
    expect(DEFAULT_SPLIT).toBe("locale");
    expect(parseSplit({ split: "device" })).toBe("device");
    expect(parseSplit({ split: "campaign" })).toBe("campaign");
    for (const value of [undefined, "", "language", "DEVICE", "Asha 0712", ["device"]]) expect(parseSplit({ split: value })).toBe("locale");
  });
  it("writes a split other than the default, beside the filters", () => {
    expect(journeyHref(range, "en", { split: "locale" })).not.toContain("split=");
    const href = new URL(journeyHref(range, "en", { device: "mobile", split: "source" }), "http://x");
    expect(href.searchParams.get("split")).toBe("source");
    expect(href.searchParams.get("device")).toBe("mobile");
  });
});
