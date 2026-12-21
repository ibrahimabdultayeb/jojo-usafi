import { describe, expect, it } from "vitest";
import type { DashboardPeriod } from "@/lib/admin/dashboard";
import { coverage } from "@/lib/admin/journey";
import { kpiVerdict, salesReading, webReading } from "./kpi";

function period(completed: number, amount = 20000): DashboardPeriod {
  return { completed_orders: completed, units_sold: completed * 3, revenue_collected: amount, avg_order: amount,
    cancelled: 0, failed: 0, orders: completed,
    median_stage_seconds: { new: null, confirmed: null, preparing: null, dispatched: null } };
}
const orders = (n: number) => salesReading("completed", period(n));

describe("Overview selected-period KPI comparisons", () => {
  it("shows Too early for 2 → 5 completed orders, not a 150% arrow", () => {
    expect(kpiVerdict(orders(5), orders(2))).toBe("tooEarly");
  });
  it("uses the normal variation band and direction for counts", () => {
    expect(kpiVerdict(orders(26), orders(20))).toBe("same");
    expect(kpiVerdict(orders(36), orders(20))).toBe("better");
    expect(kpiVerdict(orders(20), orders(36))).toBe("worse");
    expect(kpiVerdict(salesReading("units", period(12)), salesReading("units", period(3)))).toBe("better");
  });
  it("requires completed order samples for both money measures and honours their distinct thresholds", () => {
    for (const key of ["average", "revenue"] as const) {
      const old = salesReading(key, period(10));
      expect(kpiVerdict(salesReading(key, period(9, 90000)), old)).toBe("tooEarly");
      expect(kpiVerdict(salesReading(key, period(10, 22000)), old)).toBe(key === "average" ? "better" : "same");
    }
    expect(salesReading("revenue", { ...period(100), revenue_collected: undefined })).toBeUndefined();
  });
  it("uses the numerator and denominator, withholding rates from partial and untracked windows", () => {
    const meta = { tracking_since: "2027-01-01", retained_from: "2026-12-01", refreshed_at: "2027-02-01" };
    const covered = coverage(meta, "2027-01-02", "2027-01-09");
    const missing = coverage(meta, "2026-12-20", "2026-12-27");
    const traffic = (hits: number, sessions = 500) =>
      ({ sessions, sessions_with_order: hits, conversion: sessions ? hits / sessions : null, completed_orders: 0 });
    const current = webReading("conversion", traffic(40), covered);
    const before = webReading("conversion", traffic(10), covered);
    expect(kpiVerdict(current, before)).toBe("better");
    expect(kpiVerdict(current, before, true)).toBe("tooEarly");
    expect(kpiVerdict(current, webReading("conversion", traffic(1, 20), covered))).toBe("tooEarly");
    for (const key of ["sessions", "conversion"] as const) {
      const absent = webReading(key, traffic(0, 0), missing);
      expect(absent).toBe("untracked");
      expect(kpiVerdict(absent, before)).toBeNull();
    }
    expect(kpiVerdict(undefined, before)).toBeNull();
  });
});
