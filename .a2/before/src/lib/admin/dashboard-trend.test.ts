import { describe, expect, it } from "vitest";
import { parseOverviewRange } from "./dashboard-range";
import { alignDays, formatStageTime, previousQuery, trendSeries } from "./dashboard-trend";

describe("median stage durations", () => {
  it.each([
    [null, "—"], [-10, "—"], [NaN, "—"], [0, "<1 min"], [59, "<1 min"],
    [60, "~1 min"], [720, "~12 min"], [3599, "~1 h"], [5400, "~1.5 h"], [7560, "~2.1 h"],
  ] as const)("formats %s seconds", (seconds, expected) => {
    expect(formatStageTime(seconds, { minutes: "min", hours: "h" })).toBe(expected);
  });
});

describe("comparison by period day", () => {
  const r = parseOverviewRange({ from: "2024-03-01", to: "2024-03-03" });
  const dates = ["2024-02-27", "2024-02-28", "2024-02-29"];
  const days = dates.map((day, orders) => ({ day, orders }));

  it("matches the prior EAT period through leap day, preserving real zeroes", () => {
    expect(previousQuery(r)).toEqual({ from: "2024-02-27T00:00:00+03:00", to: "2024-03-01T00:00:00+03:00" });
    expect(alignDays([...days].reverse(), r.previousStart, r.days)).toEqual(days);
  });
  it("handles one-day comparisons across the year boundary", () => {
    const today = parseOverviewRange({ range: "today" }, new Date("2025-12-31T21:00:00Z"));
    expect(previousQuery(today)).toEqual({ from: "2025-12-31T00:00:00+03:00", to: "2026-01-01T00:00:00+03:00" });
  });
  it("rejects a failed, partial, duplicate or shifted comparison", () => {
    for (const rows of [null, [], days.slice(0, 2), [days[0], days[0], days[2]]]) {
      expect(alignDays(rows, r.previousStart, r.days)).toBeNull();
    }
    expect(alignDays(days, r.start, r.days)).toBeNull();
  });
});

it("limits staff to counts and keeps the earliest tied peak", () => {
  const rows = [2, 4, 4].map((orders, i) => ({ day: String(i), orders, revenue: 500, gross_profit: 75 }));
  expect(trendSeries(rows, "order_staff")).toEqual([{ metric: "orders", values: [2, 4, 4], best: 1, total: 10 }]);
  expect(trendSeries(rows, "manager").map(s => s.metric)).toEqual(["revenue", "profit", "orders"]);
});

it("distinguishes no trade, uncovered sales, and negative profit", () => {
  const quiet = { day: "2026-01-01", orders: 0, product_sales: 0, gross_profit: 0 };
  const missing = { ...quiet, day: "2026-01-02", product_sales: 100, gross_profit: null };
  const loss = { ...missing, day: "2026-01-03", gross_profit: -20 };
  expect(trendSeries([quiet], "owner").find(s => s.metric === "orders")).toMatchObject({ total: 0, best: null });
  expect(trendSeries([quiet, missing], "owner")[0]).toMatchObject({ total: null, best: null });
  expect(trendSeries([quiet, missing, loss], "owner")[0]).toMatchObject({ total: -20, best: 2, values: [0, null, -20] });
});
