import { CURRENCY_LABEL, formatTsh, formatDelta, formatPercentValue } from "./format";
import { describe, expect, it } from "vitest";
import { actionsFor, deltaPercent, metricsFor, metricSeries } from "./dashboard-metrics";
import { adminHref, overviewHref, parseOverviewRange } from "./dashboard-range";

describe("Dar es Salaam overview dates", () => {
  const now = new Date("2024-02-29T21:00:00Z");
  it.each([
    [undefined, "2024-02-24", "2024-03-01", 7],
    ["bad", "2024-02-24", "2024-03-01", 7],
    ["today", "2024-03-01", "2024-03-01", 1],
    ["7d", "2024-02-24", "2024-03-01", 7],
    ["30d", "2024-02-01", "2024-03-01", 30],
    ["month", "2024-03-01", "2024-03-01", 1],
    ["last-month", "2024-02-01", "2024-02-29", 29],
  ] as const)("resolves %s at EAT midnight", (range, start, end, days) => {
    expect(parseOverviewRange({ range }, now)).toMatchObject({ start, end, days, compare: true });
  });
  it("links to just the displayed week in the admin language", () => {
    const path = "/admin/more/analytics/progress";
    const query = { week: "2026-12-14" };
    expect(adminHref(path, "sw", query)).toBe(path + "?week=2026-12-14&lang=sw");
    expect(adminHref(path, "en", query)).toBe(path + "?week=2026-12-14");
    expect(adminHref(path, "sw")).toBe(path + "?lang=sw");
    expect(adminHref(path, "en")).toBe(path);
  });
  it("round trips inclusive dates and compares the same number of days", () => {
    const r = parseOverviewRange({ from: "2025-12-31", to: "2026-01-01", compare: "0" });
    expect(r).toMatchObject({ days: 2, previousStart: "2025-12-29", previousEnd: "2025-12-30",
      query: { from: "2025-12-31T00:00:00+03:00", to: "2026-01-02T00:00:00+03:00" } });
    expect(overviewHref(r, "sw")).toBe("/admin?from=2025-12-31&to=2026-01-01&compare=0&lang=sw");
  });
  it.each([["2025-02-29", "2025-03-01"], ["2024-01-02", "2024-01-01"], ["2024-01-02", undefined],
    [["2024-02-01"], "2024-02-01"]])("rejects invalid custom ranges", (from, to) => {
    expect(parseOverviewRange({ from, to }, now)).toMatchObject({ invalid: true, preset: "7d" });
  });
});

it("compares gains, drops, losses and zero baselines", () => {
  expect(deltaPercent(112, 100)).toBe(12);
  expect(deltaPercent(0, 10)).toBe(-100);
  expect(deltaPercent(-50, -100)).toBe(50);
  expect(deltaPercent(0, 0)).toBeNull();
  expect(deltaPercent(42, 0)).toBeNull();
});

it("filters money even if the summary contains it", () => {
  const now = { new: 3, awaiting_confirmation: 2, confirmed: 4, preparing: 3, dispatched: 2, failed: 1, to_collect_today: 9000 };
  expect(metricsFor("order_staff")).toEqual(["orders"]);
  expect(actionsFor("order_staff", now).map(a => a.value)).toEqual([5, 4, 3, 2, 1]);
  for (const role of ["owner", "manager"] as const) {
    expect(metricsFor(role)).toEqual(["revenue", "profit", "orders", "average"]);
    expect(actionsFor(role, now).at(-1)).toMatchObject({ key: "collect", value: 9000 });
  }
});

it("divides by completions, preserves uncosted days and isolates chart failures", () => {
  const days = [{ day: "2026-12-18", orders: 5, product_sales: 41001, gross_profit: null }];
  expect(metricSeries("average", days, { "2026-12-18": 2 })).toEqual([20501]);
  expect(metricSeries("profit", days, null)).toEqual([null]);
  expect(metricSeries("orders", days, null)).toEqual([5]);
  expect(metricSeries("average", days, null)).toBeNull();
  expect(metricSeries("revenue", days, null)).toBeNull();
  expect(metricSeries("orders", null, null)).toBeNull();
});

it("keeps full TZS rows and scales headlines beside the currency label", () => {
  expect(CURRENCY_LABEL).toBe("TZS");
  expect(formatTsh(32_200)).toBe("TZS 32,200");
  expect(formatTsh(1_520_400)).toBe("TZS 1,520,400");
  expect(formatTsh(99_999, "headline")).toBe("99,999");
  expect(formatTsh(100_000, "headline")).toBe("100.0K");
  expect(formatTsh(216_364, "headline")).toBe("216.4K");
  expect(formatTsh(1_000_000, "headline")).toBe("1.0M");
  expect(formatTsh(-1_520_400, "headline")).toBe("-1.5M");
});

it("rounds percentages by purpose", () => {
  expect(formatPercentValue(31.678)).toBe("31.7");
  expect(formatPercentValue(53)).toBe("53");
  expect(formatDelta(323.8, "New")).toBe("324%");
  expect(formatDelta(-10, "New")).toBe("10%");
  expect(formatDelta(-4.82, "New")).toBe("4.8%");
  expect(formatDelta(deltaPercent(42, 0), "Mpya")).toBe("Mpya");
});
