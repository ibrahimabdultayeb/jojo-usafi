import { describe, expect, it } from "vitest";
import { addDays, coverageCell, weekOf, type Entry } from "@/lib/admin/progress/index";
import { weeklySnapshot } from "./weekly";

// Sunday at 21:00 UTC is already Monday in Dar es Salaam.
const monday = "2027-03-07T21:01:00Z";
function series(orders: number[], now = monday, tracked = true) {
  const settings = {
    now, tradingSince: "2026-01-01", trackingSince: tracked ? "2026-01-01" : null,
    webCountsFrom: "2026-01-01", retainedFrom: "2026-01-01", exclusions: [], possibleGapDays: [],
  };
  return orders.map((value, i) => {
    const period = weekOf(addDays("2027-03-08", 7 * (i + 1 - orders.length)));
    const web = coverageCell(period, "web", settings);
    const count = (n: number): Entry["sample"] => ({ kind: "count", value: n });
    return { ...period, settings, hasDemoOrders: true,
      completedOrders: { cell: coverageCell(period, "trading", settings), sample: count(value) },
      visits: { cell: web, sample: count(300) },
      conversion: { cell: web, sample: { kind: "rate" as const, hits: 18, total: 300 } },
    };
  });
}

describe("Overview weekly results", () => {
  it("uses the last closed week on Monday and never judges 2 → 5 as a big increase", () => {
    const card = weeklySnapshot(series([2, 5, 100]), "en")!;
    expect(card).toMatchObject({ monday: true, start: "2027-03-01", end: "2027-03-07", demo: true });
    expect(card.rows.map(r => r.key)).toEqual(["completedOrders", "visits", "conversion"]);
    expect(card.rows[0]).toMatchObject({ status: "tooEarly", value: "5" });
    expect(card.rows[0].explanation).toContain("10");
    expect(card.rows[2].value).toBe("6%");
  });

  it("keeps an open Tuesday out of comparisons even with large totals", () => {
    const card = weeklySnapshot(series([30, 180], "2027-03-09T10:00:00Z"), "sw")!;
    expect(card).toMatchObject({ monday: false, start: "2027-03-08", end: "2027-03-09" });
    expect(card.rows[0]).toMatchObject({ status: "tooEarly", value: "180" });
    expect(card.rows[0].explanation).toMatch(/Wiki hii/);
  });

  it("uses the typical week instead of the most recent outlier and formats each language", () => {
    for (const locale of ["en", "sw"] as const) {
      const { rows } = weeklySnapshot(series([20, 20, 20, 80, 36, 0]), locale)!;
      expect(rows[0].status).toBe("better");
      expect(rows[0].explanation).toContain("20");
      expect(rows[1].status).toBe("same");
      expect(rows[2].explanation).toContain("6%");
      for (const r of rows) expect(r.explanation).not.toMatch(/[{}]/);
    }
  });

  it("names the four-week window when S1 widens a sparse weekly comparison", () => {
    const { rows } = weeklySnapshot(series([2, 2, 2, 2, 9, 9, 9, 9, 0]), "en")!;
    expect(rows[0]).toMatchObject({ status: "better", value: "9" });
    expect(rows[0].explanation).toMatch(/four weeks.*36.*8/);
  });

  it("explains tracking gaps once and keeps the reported figures in both languages", () => {
    const weeks = series([30, 15, 0]);
    const last = weeks[1];
    for (const entry of [last.visits, last.conversion]) {
      entry.cell = { ...entry.cell, state: "possibleGap", why: "gap" };
    }
    for (const locale of ["en", "sw"] as const) {
      const { rows } = weeklySnapshot(weeks, locale)!;
      const explanation = locale === "en" ? "Not judged until someone checks it." : "Haitolewi uamuzi hadi ikaguliwe.";
      expect(rows[1]).toMatchObject({ status: "possibleGap", value: "300", explanation });
      expect(rows[2]).toMatchObject({ status: "possibleGap", value: "6%", explanation });
    }
  });

  it("does not judge a partial week even if the numbers look decisive", () => {
    const weeks = series([10, 100, 0]);
    const current = weeks[1].completedOrders;
    current.cell = { ...current.cell, state: "partial", why: "started", date: "2027-03-03" };
    const { rows } = weeklySnapshot(weeks, "en")!;
    expect(rows[0]).toMatchObject({ status: "partial", value: "100" });
    expect(rows[0].explanation).toMatch(/3 Mar 2027/);
  });

  it("withholds untracked numbers even if a raw sample exists and distinguishes a failed read", () => {
    expect(weeklySnapshot([], "en")).toBeNull();
    const { rows } = weeklySnapshot(series([30, 0, 50], monday, false), "en")!;
    expect(rows[0]).toMatchObject({ value: "0", status: "worse" });
    for (const row of rows.slice(1)) expect(row).toMatchObject({ value: null, status: "untracked" });
  });
});
