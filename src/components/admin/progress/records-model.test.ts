import { describe, expect, it } from "vitest";
import type { ProgressRow } from "@/lib/admin/progress";
import { addDays, type CoverageState, type Sample } from "@/lib/admin/progress/index";
import { en } from "@/lib/i18n/dictionaries/en";
import { sw } from "@/lib/i18n/dictionaries/sw";
import { pausedText, streakLength } from "./format";
import { buildRecords, countedWeeks, MAX_DAYS, MAX_WEEKS, recordable, recordSpan, streak, type Step } from "./records-model";

/*
 * Slice S11 (analytics plan F9): records and streaks from S2's live weekly and
 * daily rows. No records before 4 counted weeks; a period that was not counted
 * pauses a streak; order staff see no money records.
 */

type P = {
  trading?: CoverageState; web?: CoverageState; why?: string; webWhy?: string;
  completed?: number; placed?: number; visits?: number; conversion?: [orders: number, visits: number];
  confirm?: [minutes: number, n: number]; delivered?: [firstTime: number, dispatched: number];
  stockOut?: number; sales?: number;
};
const MONDAY = "2027-01-04";
const NO_DATA: readonly CoverageState[] = ["untracked", "notTrading", "expired"];

/** Just the parts of S2's rows that records and streaks read. */
function row(grain: "week" | "day", start: string, p: P = {}, money = true): ProgressRow {
  const end = addDays(start, grain === "week" ? 7 : 1);
  const cell = (family: "web" | "trading", state: CoverageState, why?: string) => ({
    grain, start, end, family, state, why: why ?? (state === "covered" ? "whole" : "excluded"), date: null, excludedMinutes: 0,
  });
  const trading = cell("trading", p.trading ?? "covered", p.why), web = cell("web", p.web ?? "covered", p.webWhy);
  const on = (c: typeof trading) => (s: Sample) => ({ cell: c, sample: NO_DATA.includes(c.state) ? null : s });
  const tr = on(trading), wb = on(web);
  const completed = p.completed ?? 20;
  const [hits, total] = p.conversion ?? [6, 200];
  const [minutes, n] = p.confirm ?? [30, 12];
  const [firstTime, dispatched] = p.delivered ?? [10, 10];
  return {
    grain, start, end, hasDemoOrders: false,
    coverage: { web, trading },
    visits: wb({ kind: "count", value: p.visits ?? 200 }),
    conversion: wb({ kind: "rate", hits, total }),
    ordersPlaced: tr({ kind: "count", value: p.placed ?? completed }),
    completedOrders: tr({ kind: "count", value: completed }),
    timeToConfirm: tr({ kind: "medianTime", minutes: n ? minutes : null, n }),
    firstTimeDelivery: tr({ kind: "rate", hits: firstTime, total: dispatched }),
    stockOutDays: tr({ kind: "count", value: p.stockOut ?? 0 }),
    ...(money ? { money: { productSales: tr({ kind: "moneyTotal", tzs: p.sales ?? completed * 20_000, n: completed }) } } : {}),
  } as unknown as ProgressRow;
}
const weeks = (list: P[], money = true) => list.map((p, i) => row("week", addDays(MONDAY, 7 * i), p, money));
const days = (list: P[], money = true) => list.map((p, i) => row("day", addDays(MONDAY, i), p, money));
const repeat = (count: number, p: P = {}): P[] => Array.from({ length: count }, () => ({ ...p }));
/** The week (or day) still running: partial, and not judged yet. */
const RUNNING: P = { trading: "partial", web: "partial", why: "inProgress", webWhy: "inProgress" };
const owner = (w: ProgressRow[], d: ProgressRow[] = []) => buildRecords({ weeks: w, days: d, role: "owner" });

describe("the 4-week rule: no records before 4 counted weeks", () => {
  it("shows no records and no streaks at all with 3 counted weeks, however big the numbers", () => {
    const r = owner(weeks([{ completed: 30 }, { completed: 90, visits: 900 }, { completed: 60 }, RUNNING]), days(repeat(24, { completed: 9 })));
    expect(r.counted).toEqual({ trading: 3, web: 3 });
    expect(r.ready).toEqual({ trading: false, web: false });
    expect(r.rows).toEqual([]);
    expect(r.streaks).toEqual([]);
  });

  it("opens records at exactly 4 counted weeks", () => {
    const r = owner(weeks([{ completed: 30 }, { completed: 90 }, { completed: 60 }, { completed: 40 }, RUNNING]), days(repeat(29)));
    expect(r.ready).toEqual({ trading: true, web: true });
    expect(r.rows.find(x => x.id === "completedOrders")!.week).toMatchObject({ start: addDays(MONDAY, 7), value: 90 });
  });

  it("counts neither partial nor untracked weeks toward the 4, and never makes them a record", () => {
    const list: P[] = [
      { completed: 30 }, { completed: 31 }, { completed: 500, trading: "partial", why: "started" },
      { completed: 32, trading: "untracked" }, { completed: 29 },
    ];
    expect(owner(weeks(list)).counted.trading).toBe(3);
    expect(owner(weeks(list)).ready.trading).toBe(false);
    const r = owner(weeks([...list, { completed: 33 }]));
    expect(r.counted.trading).toBe(4);
    expect(r.rows.find(x => x.id === "completedOrders")!.week).toMatchObject({ value: 33 });
  });

  it("opens each family on its own: website weeks before clean counting keep website records closed", () => {
    const r = owner(weeks([...repeat(2, { web: "beforeClean" }), ...repeat(3), RUNNING]), days(repeat(36)));
    expect(r.counted).toEqual({ trading: 5, web: 3 });
    expect(r.rows.map(x => x.id)).toEqual(["completedOrders", "productSales", "timeToConfirm", "firstTimeDelivery"]);
    expect(r.streaks.map(s => s.id)).toEqual(["ordersTypical", "deliveries", "stock"]);
  });
});

describe("records: the best fully counted week and day", () => {
  it("names the best week and the best day; a tie stays with the period that set it first", () => {
    const r = owner(
      weeks([{ completed: 30 }, { completed: 44 }, { completed: 44 }, { completed: 20 }]),
      days([{ completed: 3 }, { completed: 9 }, { completed: 9, trading: "partial", why: "inProgress" }, ...repeat(3, { completed: 9 }), { completed: 12, trading: "partial", why: "inProgress" }]),
    );
    const orders = r.rows.find(x => x.id === "completedOrders")!;
    expect(orders.week).toMatchObject({ start: addDays(MONDAY, 7), value: 44 });
    expect(orders.day).toMatchObject({ start: addDays(MONDAY, 1), value: 9 });
  });

  it("treats faster as better for time to confirm", () => {
    const r = owner(weeks([{ confirm: [40, 12] }, { confirm: [25, 15] }, { confirm: [31, 20] }, { confirm: [28, 11] }]));
    expect(r.rows.find(x => x.id === "timeToConfirm")!.week).toMatchObject({ start: addDays(MONDAY, 7), value: 25 });
  });

  it("needs S1's minimum sample for rates (30) and times (10 orders), so a lucky small week is no record", () => {
    const r = owner(weeks([
      { conversion: [5, 10], confirm: [3, 5] }, { conversion: [8, 100], confirm: [20, 12] },
      { conversion: [6, 100], confirm: [22, 10] }, { conversion: [1, 2], confirm: [1, 9] },
    ]));
    expect(r.rows.find(x => x.id === "conversion")!.week).toMatchObject({ start: addDays(MONDAY, 7), value: 0.08 });
    expect(r.rows.find(x => x.id === "timeToConfirm")!.week).toMatchObject({ start: addDays(MONDAY, 7), value: 20 });
    expect(recordable({ kind: "rate", hits: 29, total: 29 }, "higher")).toBe(false);
    expect(recordable({ kind: "medianTime", minutes: 4, n: 9 }, "lower")).toBe(false);
  });

  it("never calls a zero the best", () => {
    const r = owner(weeks(repeat(4, { delivered: [0, 0], visits: 0, conversion: [0, 0] })));
    expect(r.rows.find(x => x.id === "firstTimeDelivery")!.week).toBeNull();
    expect(r.rows.find(x => x.id === "visits")!.week).toBeNull();
    expect(recordable({ kind: "count", value: 0 }, "higher")).toBe(false);
  });

  it("marks a new record only when the latest counted week beats at least 4 counted weeks before it", () => {
    const rising = [{ completed: 10 }, { completed: 11 }, { completed: 12 }, { completed: 13 }];
    expect(owner(weeks(rising)).rows[0].week).toMatchObject({ value: 13, fresh: false });
    expect(owner(weeks([...rising, { completed: 14 }, RUNNING])).rows[0].week).toMatchObject({ value: 14, fresh: true });
    expect(owner(weeks([...rising, { completed: 14 }, { completed: 12 }])).rows[0].week).toMatchObject({ value: 14, fresh: false });
  });
});

describe("streaks: a period that was not counted pauses, never breaks or extends", () => {
  const steps = (list: Step[]) => list.map((step, i) => ({ start: addDays(MONDAY, 7 * i), step }));

  it("keeps a run going over a pause without counting the paused period", () => {
    const { current, longest } = streak(steps(["extend", "extend", "pause", "extend"]));
    expect(current).toMatchObject({ length: 3, from: MONDAY, to: addDays(MONDAY, 21), paused: 1 });
    expect(longest).toMatchObject({ length: 3 });
  });

  it("a pause neither ends a run nor starts one; only a miss breaks it", () => {
    const { current, longest } = streak(steps(["pause", "extend", "extend", "pause", "extend", "break", "pause", "extend"]));
    expect(longest).toMatchObject({ length: 3, from: addDays(MONDAY, 7), paused: 1 });
    expect(current).toMatchObject({ length: 1, from: addDays(MONDAY, 49), paused: 0 });
    expect(streak(steps(["pause", "pause"]))).toEqual({ current: null, longest: null });
  });

  it("weeks at or above typical visits: an untracked test week pauses the streak; the week still running is not a pause", () => {
    // Typical needs 4 counted weeks first. Week 5: 250 against a typical 200 → extends.
    // Week 6 was a test window (not tracked) → pauses. Week 7: 210 against typical 205 → extends.
    const r = owner(weeks([
      { visits: 200 }, { visits: 210 }, { visits: 190 }, { visits: 200 },
      { visits: 250 }, { web: "untracked", webWhy: "excluded" }, { visits: 210 }, RUNNING,
    ]));
    const visits = r.streaks.find(s => s.id === "visitsTypical")!;
    expect(visits.current).toMatchObject({ length: 2, from: addDays(MONDAY, 28), paused: 1 });
    expect(visits.grain).toBe("week");
  });

  it("weeks at or above typical completed orders: a week below typical breaks it", () => {
    const r = owner(weeks([...repeat(4), { completed: 25 }, { completed: 24 }, { completed: 12 }, { completed: 22 }, RUNNING]));
    const orders = r.streaks.find(s => s.id === "ordersTypical")!;
    expect(orders.longest).toMatchObject({ length: 2, from: addDays(MONDAY, 28) });
    expect(orders.current).toMatchObject({ length: 1, from: addDays(MONDAY, 49) });
  });

  it("delivery days: all first time extends, any miss breaks, a day with no deliveries is skipped", () => {
    const r = owner(weeks(repeat(4)), days([
      { delivered: [3, 3] }, { delivered: [0, 0] }, { delivered: [2, 2] }, { delivered: [1, 2] }, { delivered: [4, 4] },
      { delivered: [1, 3] }, { ...RUNNING, delivered: [0, 2] },
    ]));
    const d = r.streaks.find(s => s.id === "deliveries")!;
    expect(d.longest).toMatchObject({ length: 2, from: MONDAY, to: addDays(MONDAY, 2), paused: 0 });
    expect(d.current).toMatchObject({ length: 1, from: addDays(MONDAY, 4), paused: 0 });
  });

  it("delivery days: yesterday waits until today is over, so an order still on the road is not a miss", () => {
    const deliveries = (list: P[]) => owner(weeks(repeat(4)), days(list)).streaks.find(s => s.id === "deliveries")!;
    // Yesterday: 1 of 3 delivered so far, 2 still out. Not judged yet: the run of 2 goes on.
    expect(deliveries([{ delivered: [2, 2] }, { delivered: [2, 2] }, { delivered: [1, 3] }, RUNNING]).current).toMatchObject({ length: 2 });
    // A day later it is judged: had those 2 failed, the run is broken.
    const later = deliveries([{ delivered: [2, 2] }, { delivered: [2, 2] }, { delivered: [1, 3] }, { delivered: [3, 3] }, RUNNING]);
    expect(later.current).toBeNull();
    expect(later.longest).toMatchObject({ length: 2 });
  });

  it("stock days: a stock-out breaks the run, but today's is not judged until the day is over", () => {
    const r = owner(weeks(repeat(4)), days([{}, {}, { stockOut: 1 }, {}, {}, { ...RUNNING, stockOut: 3 }]));
    const s = r.streaks.find(x => x.id === "stock")!;
    expect(s.current).toMatchObject({ length: 2, from: addDays(MONDAY, 3), paused: 0 });
    // Two runs of 2: the longest is the latest, so it is the one still running.
    expect(s.longest).toMatchObject({ length: 2, from: addDays(MONDAY, 3) });
  });
});

describe("roles: order staff see no money records", () => {
  it("gives order staff orders placed instead of product sales, even if money were returned", () => {
    const r = buildRecords({ weeks: weeks(repeat(4)), days: days(repeat(28)), role: "order_staff" });
    expect(r.finance).toBe(false);
    expect(r.rows.map(x => x.id)).toEqual(["completedOrders", "ordersPlaced", "visits", "conversion", "timeToConfirm", "firstTimeDelivery"]);
    expect(r.rows.some(x => x.unit === "tzs")).toBe(false);
  });

  it("gives the Owner and a Manager product sales, with its best week and day", () => {
    for (const role of ["owner", "manager"] as const) {
      const r = buildRecords({ weeks: weeks([...repeat(3), { completed: 30, sales: 900_000 }]), days: days([{ completed: 4, sales: 120_000 }]), role });
      const sales = r.rows.find(x => x.id === "productSales")!;
      expect(sales).toMatchObject({ unit: "tzs", week: { value: 900_000 }, day: { value: 120_000 } });
    }
  });

  it("drops money records when the database returned no money, whatever the role", () => {
    const r = owner(weeks(repeat(4), false), days(repeat(28), false));
    expect(r.finance).toBe(false);
    expect(r.rows.map(x => x.id)).not.toContain("productSales");
  });
});

describe("recordSpan: read only back to when counting began", () => {
  const settings = (over: Partial<ProgressRow["settings"]>) => ({
    now: "2027-03-03T10:00:00+03:00", tradingSince: null, trackingSince: null, webCountsFrom: null,
    retainedFrom: "2026-02-03T10:00:00+03:00", exclusions: [], possibleGapDays: [], ...over,
  }) as ProgressRow["settings"];

  it("covers every week and day from the trading start to today", () => {
    expect(recordSpan(settings({ tradingSince: "2027-01-04" }))).toEqual({ weeks: 9, days: 59 });
  });

  it("uses the later of tracking and clean counting for the website, and the earlier family overall", () => {
    expect(recordSpan(settings({ webCountsFrom: "2027-02-01", trackingSince: "2026-12-01T09:00:00+03:00" }))).toEqual({ weeks: 5, days: 31 });
    expect(recordSpan(settings({ webCountsFrom: "2027-02-01" }))).toBeNull();
    expect(recordSpan(settings({ tradingSince: "2027-02-22", webCountsFrom: "2027-02-01", trackingSince: "2026-12-01T09:00:00+03:00" })))
      .toEqual({ weeks: 5, days: 31 });
  });

  it("is null before any counting, and stays within S2's limits", () => {
    expect(recordSpan(settings({}))).toBeNull();
    expect(recordSpan(settings({ tradingSince: "2027-03-04" }))).toBeNull();
    expect(recordSpan(settings({ tradingSince: "2020-01-06" }))).toEqual({ weeks: MAX_WEEKS, days: MAX_DAYS });
  });

  it("agrees with countedWeeks on what counts", () => {
    expect(countedWeeks(weeks([{}, { trading: "partial", why: "started" }, { web: "possibleGap" }]))).toEqual({ trading: 2, web: 2 });
  });
});

describe("words: whole 0, 1 and many forms in English and Kiswahili", () => {
  it("names a streak's length", () => {
    expect([0, 1, 3].map(n => streakLength(en, "week", n, "now"))).toEqual(["None right now", "1 week", "3 weeks"]);
    expect([0, 1, 12].map(n => streakLength(en, "day", n, "ever"))).toEqual(["None yet", "1 day", "12 days"]);
    expect([0, 1, 3].map(n => streakLength(sw, "week", n, "now"))).toEqual(["Hakuna kwa sasa", "Wiki 1", "Wiki 3"]);
    expect([0, 1, 12].map(n => streakLength(sw, "day", n, "ever"))).toEqual(["Bado hakuna", "Siku 1", "Siku 12"]);
  });

  it("agrees a pause note in number", () => {
    expect(pausedText(en, "week", 1)).toMatch(/^Paused over 1 week that was not counted\./);
    expect(pausedText(en, "week", 2)).toMatch(/^Paused over 2 weeks that were not counted\./);
    expect(pausedText(en, "day", 3)).toMatch(/^Paused over 3 days that were not counted\./);
    expect(pausedText(sw, "week", 1)).toContain("wiki 1 ambayo haikuhesabiwa");
    expect(pausedText(sw, "day", 2)).toContain("siku 2 ambazo hazikuhesabiwa");
  });

  it("never prints 'Only 0' or '0 weeks' for a streak", () => {
    for (const t of [en, sw]) {
      for (const grain of ["week", "day"] as const) {
        for (const when of ["now", "ever"] as const) expect(streakLength(t, grain, 0, when)).not.toMatch(/\b0\b/);
      }
    }
  });
});
