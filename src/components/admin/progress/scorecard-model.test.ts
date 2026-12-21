import { describe, expect, it } from "vitest";
import type { ProgressRow } from "@/lib/admin/progress";
import {
  addDays, coverageCell, shopDateOf, toInstant, weekStart,
  type CoverageCell, type Period, type ProgressSettings, type Sample,
} from "@/lib/admin/progress/index";
import { getDictionary } from "@/lib/i18n";
import { reasonText } from "./format";
import { buildScorecard, FIRST_VERDICT_DAY, headlineIds } from "./scorecard-model";

/*
 * Slice S3 rules (analytics plan Part 6): "Too early" before 11 Jan; order
 * staff see no money rows; untracked weeks never become zero; weeks before
 * clean counting are greyed, not hidden.
 */

type Settings = ProgressRow["settings"];
type Week = { visits?: number; converted?: number; placed?: number; completed?: number; sales?: number; profit?: number | null };

const settings = (over: Partial<Settings> = {}): Settings => ({
  now: "2027-01-12T10:00:00+03:00",
  trackingSince: "2026-12-19T09:00:00+03:00",
  webCountsFrom: "2026-11-02",
  tradingSince: "2026-11-02",
  retainedFrom: "2025-12-19T00:00:00+03:00",
  exclusions: [],
  possibleGapDays: [],
  ...over,
});

// The same rule as S2's reader: website observation starts at the later of tracking and clean counting.
function webCell(period: Period, s: Settings): CoverageCell {
  const clean = s.webCountsFrom;
  const trackingSince = !clean || !s.trackingSince ? null
    : toInstant(s.trackingSince) > toInstant(clean) ? s.trackingSince : clean;
  return coverageCell(period, "web", { ...s, trackingSince, webCountsFrom: period.start } as ProgressSettings);
}

/** Thirteen S2-shaped weeks ending with the current one. */
function weeks(s: Settings, data: (start: string) => Week = () => ({}), finance = true): ProgressRow[] {
  const first = addDays(weekStart(shopDateOf(s.now)), -7 * 12);
  return Array.from({ length: 13 }, (_, i) => {
    const start = addDays(first, 7 * i);
    const period: Period = { grain: "week", start, end: addDays(start, 7) };
    const trading = coverageCell(period, "trading", s as ProgressSettings);
    const web = webCell(period, s);
    const t = trading.state !== "notTrading" && trading.state !== "untracked";
    const w = web.state !== "untracked" && web.state !== "expired";
    const d = data(start);
    const completed = d.completed ?? 0, placed = d.placed ?? 0, visits = d.visits ?? 0, sales = d.sales ?? 0;
    const count = (value: number): Sample => ({ kind: "count", value });
    const rate = (hits: number, total: number): Sample => ({ kind: "rate", hits, total });
    const time: Sample = { kind: "medianTime", minutes: null, n: 0 };
    const on = (cell: CoverageCell, ok: boolean, sample: Sample) => ({ cell, sample: ok ? sample : null });
    return {
      ...period, settings: s, hasDemoOrders: true, coverage: { web, trading },
      visits: on(web, w, count(visits)), conversion: on(web, w, rate(d.converted ?? 0, visits)),
      addToCart: on(web, w, rate(0, 0)), checkoutCompletion: on(web, w, rate(0, 0)), searchMisses: on(web, w, rate(0, 0)),
      ordersPlaced: on(trading, t, count(placed)), completedOrders: on(trading, t, count(completed)),
      cancellationRate: on(trading, t, rate(0, placed)), newBuyers: on(trading, t, count(0)),
      returningShare: on(trading, t, rate(0, completed)), timeToConfirm: on(trading, t, time),
      timeToDeliver: on(trading, t, time), firstTimeDelivery: on(trading, t, rate(0, 0)),
      issueRate: on(trading, t, rate(0, completed)), stockOutDays: on(trading, t, count(0)), fourWeeks: null,
      ...(finance ? { money: {
        productSales: on(trading, t, { kind: "moneyTotal", tzs: sales, n: completed }),
        revenue: on(trading, t, { kind: "moneyTotal", tzs: sales, n: completed }),
        averageOrder: on(trading, t, { kind: "averageMoney", tzs: completed ? Math.round(sales / completed) : null, n: completed }),
        costCoverage: d.profit == null ? null : 1,
        grossProfit: t && d.profit != null ? { cell: trading, sample: { kind: "moneyTotal", tzs: d.profit, n: completed } } : null,
      } } : {}),
    } as unknown as ProgressRow;
  });
}

const row = (card: ReturnType<typeof buildScorecard>, id: string) => card.rows.find(r => r.id === id)!;
// Every week 20 completed orders, except the week under test with 36 (plan §3.2: Better).
const busy = (target: string) => (start: string): Week => ({ completed: start === target ? 36 : 20, placed: 25, sales: 500_000 });

describe("'Too early' before Mon 11 Jan 2027", () => {
  it("holds back a real verdict until the first verdict day", () => {
    const card = buildScorecard(weeks(settings({ now: "2027-01-05T10:00:00+03:00" }), busy("2026-12-28")), "owner");
    expect(card.selected).toBe("2026-12-28");
    expect(card.verdictsFrom).toBe(FIRST_VERDICT_DAY);
    const completed = row(card, "completedOrders");
    expect(completed.value).toBe(36); // the number itself is still shown
    expect(completed.verdict).toMatchObject({
      verdict: "tooEarly", held: true, direction: null, reason: { key: "firstVerdicts", values: { date: "2027-01-11" } },
    });
    expect(completed.vsTypical?.verdict).toBe("tooEarly");
    expect(completed.vsPrevious?.verdict).toBe("tooEarly");
  });

  it("no verdict anywhere on the page reads Better, Same or Worse before then", () => {
    const card = buildScorecard(weeks(settings({ now: "2027-01-10T23:00:00+03:00" }), busy("2027-01-04")), "owner", "2027-01-04");
    const verdicts = card.rows.flatMap(r => [r.verdict, r.vsTypical, r.vsPrevious]).map(c => c?.verdict ?? null);
    expect(verdicts.filter(v => v === "better" || v === "same" || v === "worse")).toEqual([]);
  });

  it("shows the real verdict from Mon 11 Jan", () => {
    const card = buildScorecard(weeks(settings({ now: "2027-01-11T09:00:00+03:00" }), busy("2027-01-04")), "owner");
    expect(card.verdictsFrom).toBeNull();
    expect(row(card, "completedOrders").verdict).toMatchObject({
      verdict: "better", held: false, direction: "up", reason: { key: "aboveTypical", values: { value: 36, typical: 20 } },
    });
  });

  it("keeps a genuine 'too few' reason, rather than replacing it", () => {
    // One order a week: even 4 weeks together (4 against 4) are too few to judge.
    const card = buildScorecard(weeks(settings({ now: "2027-01-05T10:00:00+03:00" }), () => ({ completed: 1 })), "owner");
    expect(row(card, "completedOrders").verdict).toMatchObject({ verdict: "tooEarly", held: false, reason: { key: "tooFewCount" } });
  });
});

describe("money rows (plan §3.7)", () => {
  it("order staff get no money rows at all, and orders placed lead instead", () => {
    const card = buildScorecard(weeks(settings(), busy("2027-01-04"), false), "order_staff");
    expect(card.finance).toBe(false);
    expect(card.rows.map(r => r.group)).not.toContain("sales");
    expect(card.rows.map(r => r.id)).not.toEqual(expect.arrayContaining(["productSales"]));
    for (const id of ["productSales", "revenue", "averageOrder", "grossProfit"]) expect(card.rows.find(r => r.id === id)).toBeUndefined();
    expect(card.rows.filter(r => r.top).map(r => r.id)).toEqual(expect.arrayContaining(["ordersPlaced"]));
  });

  it("never shows money to order staff even if a payload carried it", () => {
    const card = buildScorecard(weeks(settings(), busy("2027-01-04"), true), "order_staff");
    expect(card.rows.some(r => r.group === "sales")).toBe(false);
  });

  it("the Owner and Manager see every money row", () => {
    for (const role of ["owner", "manager"] as const) {
      const card = buildScorecard(weeks(settings(), busy("2027-01-04")), role);
      expect(card.rows.filter(r => r.group === "sales").map(r => r.id)).toEqual(["productSales", "revenue", "averageOrder", "grossProfit"]);
      expect(card.rows.filter(r => r.top).map(r => r.id).sort()).toEqual([...headlineIds(true)].sort());
    }
  });

  it("gross profit with too few cost prices is withheld, never zero", () => {
    const card = buildScorecard(weeks(settings(), () => ({ completed: 20, sales: 400_000, profit: null })), "owner");
    expect(row(card, "grossProfit")).toMatchObject({ value: null, verdict: { verdict: null, reason: { key: "noProfit" } } });
  });
});

describe("honest weeks: never zero", () => {
  const before = settings({ now: "2026-12-21T10:00:00+03:00", webCountsFrom: null, tradingSince: null });

  it("greys weeks before clean counting, and keeps weeks before tracking as not tracked", () => {
    const card = buildScorecard(weeks(before, () => ({ visits: 0 })), "owner");
    const strip = Object.fromEntries(card.weeks.map(w => [w.start, w.web]));
    expect(strip["2026-12-07"]).toBe("untracked");
    expect(strip["2026-12-14"]).toBe("beforeClean"); // tracking began Sat 19 Dec
    expect(strip["2026-12-21"]).toBe("beforeClean");
    expect(card.selected).toBe("2026-12-14");
    expect(row(card, "visits")).toMatchObject({ state: "beforeClean", value: null, verdict: { verdict: null, reason: { key: "beforeClean" } } });
  });

  it("an untracked week has no number in the row or the trend line", () => {
    const card = buildScorecard(weeks(before, () => ({ visits: 0 })), "owner", "2026-12-07");
    const visits = row(card, "visits");
    expect(visits).toMatchObject({
      state: "untracked", value: null, verdict: { verdict: null, reason: { key: "notTracked", values: { date: "2026-12-19" } } },
    });
    expect(visits.trend.filter(p => p.state === "untracked").every(p => p.value === null)).toBe(true);
  });

  it("weeks before trading say 'not trading yet', with no number", () => {
    const card = buildScorecard(weeks(before), "owner");
    expect(row(card, "completedOrders")).toMatchObject({ state: "notTrading", value: null, verdict: { verdict: null, reason: { key: "notTradingYet" } } });
    expect(card.anyCounted).toBe(false);
    expect(card.history).toEqual({ trading: 0, web: 0 });
  });

  it("a counted zero stays a zero", () => {
    const card = buildScorecard(weeks(settings(), () => ({ completed: 0 })), "owner");
    expect(row(card, "completedOrders")).toMatchObject({ state: "covered", value: 0 });
  });

  it("the clean-counting week itself is partial, not greyed", () => {
    const card = buildScorecard(weeks(settings({ now: "2026-12-23T10:00:00+03:00", webCountsFrom: "2026-12-21" })), "owner");
    expect(card.weeks.at(-1)).toMatchObject({ start: "2026-12-21", web: "partial", current: true });
    expect(card.weeks.at(-2)).toMatchObject({ start: "2026-12-14", web: "beforeClean" });
  });
});

describe("zero counts read as words, never 'Only 0'", () => {
  // A quiet week: no orders, visits, deliveries or payments anywhere.
  const card = buildScorecard(weeks(settings({ now: "2027-01-05T10:00:00+03:00" })), "owner");
  const say = (locale: "en" | "sw", id: string) => {
    const r = row(card, id);
    return reasonText(getDictionary(locale), r.verdict.reason, r.unit, locale);
  };

  it("names what each measure is short of", () => {
    expect(say("en", "firstTimeDelivery")).toBe("No deliveries yet. Each week needs at least 30 to judge it.");
    expect(say("en", "conversion")).toBe("No visits yet. Each week needs at least 30 to judge it.");
    expect(say("en", "revenue")).toBe("No payments yet. At least 10 are needed to judge.");
    expect(say("en", "timeToConfirm")).toBe("No orders yet. At least 10 are needed to judge.");
    expect(say("en", "completedOrders")).toBe("None so far. At least 10 are needed to judge.");
    expect(say("sw", "firstTimeDelivery")).toBe("Bado hakuna agizo lililotumwa. Kila wiki inahitaji angalau 30 ili kuamua.");
    expect(say("sw", "timeToConfirm")).toBe("Bado hakuna agizo. Yanahitajika angalau 10 ili kuamua.");
  });

  it("no row or comparison anywhere says 'only 0', in either language", () => {
    for (const locale of ["en", "sw"] as const) {
      for (const r of card.rows) {
        for (const c of [r.verdict, r.vsTypical, r.vsPrevious]) {
          if (!c) continue;
          expect(reasonText(getDictionary(locale), c.reason, r.unit, locale), `${locale} ${r.id}`)
            .not.toMatch(/\b[Oo]nly 0\b| 0 tu\b|\bni 0\b|na 0 tu/);
        }
      }
    }
  });
});

describe("choosing the week", () => {
  const rows = weeks(settings(), busy("2027-01-04"));

  it("opens on the last finished week, not the one in progress", () => {
    const card = buildScorecard(rows, "owner");
    expect([card.selected, card.previousWeek, card.nextWeek]).toEqual(["2027-01-04", "2026-12-28", "2027-01-11"]);
  });

  it("accepts any date inside a loaded week, and ignores anything else", () => {
    expect(buildScorecard(rows, "owner", "2026-12-24").selected).toBe("2026-12-21");
    expect(buildScorecard(rows, "owner", "2026-13-45").selected).toBe("2027-01-04");
    expect(buildScorecard(rows, "owner", "2020-01-06").selected).toBe("2027-01-04");
    expect(buildScorecard(rows, "owner", "2027-01-11").nextWeek).toBeNull();
  });

  it("marks holiday weeks and the week in progress on the strip", () => {
    const card = buildScorecard(rows, "owner");
    expect(card.weeks.filter(w => w.holiday).map(w => w.start)).toEqual(["2026-12-07", "2026-12-21", "2026-12-28", "2027-01-11"]);
    expect(card.weeks.filter(w => w.current).map(w => w.start)).toEqual(["2027-01-11"]);
  });
});
