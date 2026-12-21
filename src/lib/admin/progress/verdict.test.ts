import { describe, expect, it } from "vitest";
import { addDays, dayOf, weekOf, type ShopDate } from "./calendar";
import { coverageCell, type Family, type ProgressSettings } from "./coverage";
import type { Sample } from "./rules";
import { judgeDay, judgeWeek, pickTypical, type Entry, type Metric } from "./verdict";

/*
 * Analytics plan §3.3 (verdict and reason) and §3.4 (typical), built on the
 * §3.1 coverage cells and the §3.2 rules.
 */

/** Everything covered: tracking, clean counting and trading began in Nov 2026. */
const open: ProgressSettings = {
  now: "2028-01-01T00:00:00+03:00",
  trackingSince: "2026-11-01T00:00:00+03:00",
  retainedFrom: null,
  webCountsFrom: "2026-11-02",
  tradingSince: "2026-11-02",
};
const FEB = "2027-02-01"; // seven holiday-free weeks follow
const WIDE = "2027-01-18"; // eight holiday-free weeks follow

const count = (value: number): Sample => ({ kind: "count", value });
const time = (minutes: number, n = 12): Sample => ({ kind: "medianTime", minutes, n });
const rate = (hits: number, total: number): Sample => ({ kind: "rate", hits, total });

function weeks(from: ShopDate, samples: (Sample | null)[], family: Family = "trading", settings = open): Entry[] {
  return samples.map((sample, i) => ({ cell: coverageCell(weekOf(addDays(from, 7 * i)), family, settings), sample }));
}
const counts = (from: ShopDate, values: number[], family: Family = "trading", settings = open) =>
  weeks(from, values.map(count), family, settings);

const orders: Metric = { kind: "count", better: "higher" };
const failedDeliveries: Metric = { kind: "count", better: "lower" };
const confirmTime: Metric = { kind: "medianTime", better: "lower" };
const conversion: Metric = { kind: "rate", better: "higher" };

describe("verdict against the week before (§3.2 examples)", () => {
  it("20 → 26 is Same, 20 → 36 is Better, while there is no typical week yet", () => {
    const same = judgeWeek(orders, counts(FEB, [20, 26]));
    expect(same.typical).toBeNull();
    expect(same.headline).toMatchObject({ verdict: "same", reason: "withinPrevious", against: "previous", values: { value: 26, previous: 20 } });
    expect(judgeWeek(orders, counts(FEB, [20, 36])).headline).toMatchObject({ verdict: "better", reason: "abovePrevious" });
  });
});

describe("typical week (§3.4): median of the last 4 covered weeks", () => {
  it("§3.3: 46 against a typical 28 is Better; both comparisons are always returned", () => {
    const j = judgeWeek(orders, counts(FEB, [26, 28, 28, 30, 46]));
    expect(j.typical).toMatchObject({ value: 28, count: 4, holidaysLeftOut: 0 });
    expect(j.headline).toMatchObject({ verdict: "better", reason: "aboveTypical", against: "typical", values: { value: 46, typical: 28 } });
    // Against the week before (30 → 46) it is still normal wobble.
    expect(j.vsPrevious).toMatchObject({ verdict: "same", reason: "withinPrevious" });
    expect(j.headline).toBe(j.vsTypical);
  });

  it("§3.3: 31 against a typical 28 is Same", () => {
    expect(judgeWeek(orders, counts(FEB, [26, 28, 28, 30, 31])).headline)
      .toMatchObject({ verdict: "same", reason: "withinTypical", values: { value: 31, typical: 28 } });
  });

  it("uses only the 4 most recent covered weeks", () => {
    const j = judgeWeek(orders, counts(FEB, [90, 26, 28, 28, 30, 31]));
    expect(j.typical).toMatchObject({ value: 28, count: 4, starts: ["2027-03-01", "2027-02-22", "2027-02-15", "2027-02-08"] });
  });

  it("with 2 or 3 covered weeks it says 'typical (2 weeks)' and stays cautious", () => {
    const j = judgeWeek(orders, counts(FEB, [20, 22, 40]));
    expect(j.typical).toMatchObject({ value: 21, count: 2 });
    expect(j.headline).toMatchObject({ verdict: "better", against: "typical" });
    expect(j.headline.notes).toContainEqual({ key: "typicalShortWeeks", values: { count: 2 } });
  });

  it("with 0 or 1 covered weeks there is no typical; the headline falls back to the week before", () => {
    const j = judgeWeek(orders, counts(FEB, [20, 36]));
    expect([j.typical, j.vsTypical]).toEqual([null, null]);
    expect(j.headline).toBe(j.vsPrevious);
  });

  it("leaves holiday weeks out whenever at least 2 non-holiday covered weeks exist", () => {
    // 14 Dec (30) · 21 Dec Christmas (80) · 28 Dec New Year (70) · 4 Jan (32) → judge 11 Jan (40).
    const j = judgeWeek(orders, counts("2026-12-14", [30, 80, 70, 32, 40]));
    expect(j.typical).toMatchObject({ value: 31, count: 2, holidaysLeftOut: 2, starts: ["2027-01-04", "2026-12-14"] });
    expect(j.headline.notes).toEqual(expect.arrayContaining([
      { key: "holiday", values: { holiday: "zanzibarRevolution" } }, // 12 Jan is in the judged week
      { key: "typicalShortWeeks", values: { count: 2 } },
      { key: "typicalSkipsHolidays", values: {} },
    ]));
  });

  it("keeps holiday weeks when fewer than 2 non-holiday weeks exist", () => {
    const j = judgeWeek(orders, counts("2026-12-21", [80, 70, 32, 40]));
    expect(j.typical).toMatchObject({ value: 70, count: 3, holidaysLeftOut: 0 });
  });
});

describe("metrics where lower is better", () => {
  it("time to confirm: 74 min against a typical 34 is Worse; 22 min is Better", () => {
    const worse = judgeWeek(confirmTime, weeks(FEB, [time(33), time(34), time(34), time(35), time(74)]));
    expect(worse.headline).toMatchObject({ verdict: "worse", reason: "aboveTypical", direction: "up", values: { value: 74, typical: 34 } });
    const better = judgeWeek(confirmTime, weeks(FEB, [time(33), time(34), time(34), time(35), time(22)]));
    expect(better.headline).toMatchObject({ verdict: "better", reason: "belowTypical", direction: "down" });
  });

  it("failed deliveries: 10 → 30 is Worse, 30 → 10 is Better", () => {
    expect(judgeWeek(failedDeliveries, counts(FEB, [10, 30])).headline).toMatchObject({ verdict: "worse", direction: "up" });
    expect(judgeWeek(failedDeliveries, counts(FEB, [30, 10])).headline).toMatchObject({ verdict: "better", direction: "down" });
  });
});

describe("a partial week gets no verdict", () => {
  it("the week in progress shows its number but is not judged", () => {
    const midWeek = { ...open, now: "2027-02-17T12:00:00+03:00" };
    const j = judgeWeek(orders, counts(FEB, [20, 22, 60], "trading", midWeek));
    expect(j).toMatchObject({ state: "partial", shown: 60, previous: 22, vsTypical: null, vsPrevious: null });
    expect(j.headline).toMatchObject({ verdict: null, reason: "inProgress" });
  });

  it("a week where trading started mid-week is not judged, and is never used to judge others", () => {
    const s = { ...open, tradingSince: "2027-02-04" };
    const entries = counts(FEB, [100, 20, 36], "trading", s);
    expect(judgeWeek(orders, entries, { at: "2027-02-03" }).headline)
      .toMatchObject({ verdict: null, reason: "partialStart", values: { date: "2027-02-04" } });
    const last = judgeWeek(orders, entries);
    expect(last.typical).toBeNull(); // only one covered week before it
    expect(last.headline).toMatchObject({ verdict: "better", against: "previous", values: { value: 36, previous: 20 } });
  });

  it("weeks before clean counting stay visible but never judge you", () => {
    const s = { ...open, webCountsFrom: "2027-02-15" };
    const entries = counts(FEB, [500, 500, 300, 310], "web", s);
    expect(judgeWeek(orders, entries, { at: FEB })).toMatchObject({ shown: 500, headline: { verdict: null, reason: "beforeClean" } });
    expect(judgeWeek(orders, entries, { at: "2027-02-15" }).headline).toMatchObject({ verdict: "tooEarly", reason: "noHistory" });
    expect(judgeWeek(orders, entries).headline).toMatchObject({ verdict: "same", reason: "withinPrevious" });
  });
});

describe("an untracked period NEVER becomes zero", () => {
  // Tracking began 15 Feb. The database hands back 0 for the weeks before; that must not count.
  const late = { ...open, trackingSince: "2027-02-15T00:00:00+03:00", webCountsFrom: "2027-02-15" };

  it("an untracked week shows no number and no verdict, only the reason", () => {
    const j = judgeWeek(orders, counts(FEB, [0, 0, 40, 44], "web", late), { at: FEB });
    expect(j).toMatchObject({ state: "untracked", shown: null });
    expect(j.headline).toMatchObject({ verdict: null, reason: "notTracked", values: { date: "2027-02-15" } });
  });

  it("the first tracked week is not compared with the untracked zero before it", () => {
    const j = judgeWeek(orders, counts(FEB, [0, 0, 40, 44], "web", late), { at: "2027-02-15" });
    expect(j).toMatchObject({ shown: 40, previous: null, vsPrevious: null });
    expect(j.headline).toMatchObject({ verdict: "tooEarly", reason: "noHistory" }); // never "Better than 0"
  });

  it("typical ignores untracked zeros", () => {
    const j = judgeWeek(orders, counts(FEB, [0, 0, 28, 30, 31], "web", late));
    expect(j.typical).toMatchObject({ value: 29, count: 2 }); // not median(0, 0, 28, 30) = 14
    expect(j.headline).toMatchObject({ verdict: "same", reason: "withinTypical" });
  });

  it("a week wholly inside a test window is not tracked, and does not count as zero", () => {
    const s = { ...open, exclusions: [{ startsAt: "2027-02-08T00:00:00+03:00", endsAt: "2027-02-15T00:00:00+03:00" }] };
    const entries = counts(FEB, [30, 0, 34], "web", s);
    expect(judgeWeek(orders, entries, { at: "2027-02-08" })).toMatchObject({ shown: null, headline: { verdict: null, reason: "excludedWindow" } });
    expect(judgeWeek(orders, entries)).toMatchObject({ previous: null, vsPrevious: null, headline: { reason: "noHistory" } });
  });

  it("a week before trading shows 'not trading yet', not zero", () => {
    const s = { ...open, tradingSince: "2027-02-08" };
    expect(judgeWeek(orders, counts(FEB, [0, 25], "trading", s), { at: FEB }))
      .toMatchObject({ shown: null, headline: { verdict: null, reason: "notTrading", values: { date: "2027-02-08" } } });
  });
});

describe("'Too early to tell' before there is enough history (the plan's timeline)", () => {
  const plan: ProgressSettings = {
    now: "2027-01-11T08:00:00+03:00", trackingSince: "2026-12-19T09:00:00+03:00",
    retainedFrom: null, webCountsFrom: "2026-12-28", tradingSince: "2026-12-28",
  };
  const entries = weeks("2026-12-14", [null, null, count(30), count(34), count(12)], "trading", plan);

  it("the first trading week has nothing to compare with", () => {
    const j = judgeWeek(orders, entries, { at: "2026-12-28" });
    expect(j.headline).toMatchObject({ verdict: "tooEarly", reason: "noHistory" });
    expect(j.headline.notes).toContainEqual({ key: "newYear", values: {} });
  });

  it("Mon 11 Jan: 4–10 Jan is judged against 28 Dec–3 Jan, which carries a New Year note", () => {
    const j = judgeWeek(orders, entries, { at: "2027-01-04" });
    expect(j.headline).toMatchObject({ verdict: "same", against: "previous", values: { value: 34, previous: 30 } });
    expect(j.headline.notes).toContainEqual({ key: "newYearBefore", values: {} });
  });

  it("weeks before trading carry no verdict", () => {
    expect(judgeWeek(orders, entries, { at: "2026-12-21" }).headline)
      .toMatchObject({ verdict: null, reason: "notTrading", values: { date: "2026-12-28" } });
  });

  it("small numbers are Too early with the shortfall", () => {
    expect(judgeWeek(orders, counts(FEB, [4, 6])).headline)
      .toMatchObject({ verdict: "tooEarly", reason: "tooFewCount", values: { count: 6, needed: 10 } });
  });
});

describe("widening automatically to 4 weeks (§3.2)", () => {
  it("one week too small to judge: the last 4 weeks against the 4 before", () => {
    const j = judgeWeek(orders, counts(WIDE, [2, 3, 2, 3, 6, 7, 6, 7]));
    expect(j.vsTypical).toMatchObject({ verdict: "tooEarly", reason: "tooFewCount" });
    expect(j.headline).toMatchObject({
      verdict: "better", reason: "aboveFourWeeks", against: "fourWeeks", values: { value: 26, previous: 10 },
    });
  });

  it("'Too early to judge one week. Over the last 4 weeks: Same as the 4 weeks before.'", () => {
    const visits = 25; // under 30 a week, so one week can't be judged
    const j = judgeWeek(conversion, weeks(WIDE, [2, 2, 2, 2, 2, 2, 3, 2].map(h => rate(h, visits))));
    expect(j.vsTypical?.reason).toBe("tooFewBase");
    expect(j.headline).toMatchObject({ verdict: "same", reason: "withinFourWeeks", against: "fourWeeks" });
    expect(j.headline.values.value).toBeCloseTo(0.09);
    expect(j.headline.values.previous).toBeCloseTo(0.08);
  });

  it("never widens across a gap: all 8 weeks must be covered", () => {
    const s = { ...open, exclusions: [{ startsAt: "2027-01-25T00:00:00+03:00", endsAt: "2027-02-01T00:00:00+03:00" }] };
    const j = judgeWeek(orders, counts(WIDE, [2, 3, 2, 3, 6, 7, 6, 7], "web", s));
    expect(j.headline).toMatchObject({ verdict: "tooEarly", reason: "tooFewCount" });
  });

  it("median times widen only with 4-week medians from the database", () => {
    const entries = weeks(WIDE, Array.from({ length: 8 }, () => time(30, 4)));
    expect(judgeWeek(confirmTime, entries).headline).toMatchObject({ verdict: "tooEarly", reason: "tooFewOrdersMany", values: { count: 4 } });
    const j = judgeWeek(confirmTime, entries, { fourWeeks: { recent: time(40, 16), before: time(25, 16) } });
    expect(j.headline).toMatchObject({ verdict: "worse", reason: "aboveFourWeeks", values: { value: 40, previous: 25 } });
  });
});

describe("typical day (§3.4): the same weekday", () => {
  const day = (date: ShopDate, value: number): Entry => ({ cell: coverageCell(dayOf(date), "trading", open), sample: count(value) });
  // Saturdays are busy and Sundays quiet (demo data: 68 against 14).
  const days = [
    day("2027-02-06", 68), day("2027-02-07", 14), day("2027-02-13", 72), day("2027-02-14", 15),
    day("2027-02-20", 66), day("2027-02-27", 70), day("2027-03-06", 69),
  ];

  it("compares a Saturday with Saturdays only", () => {
    const j = judgeDay(orders, days, { at: "2027-03-06" });
    expect(j.typical).toMatchObject({ value: 69, count: 4 }); // median of 66, 68, 70, 72; Sundays left out
    expect(j.headline).toMatchObject({ verdict: "same", reason: "withinTypical" });
    expect(j.vsPrevious).toMatchObject({ reason: "withinSameDay", against: "sameDay", values: { value: 69, previous: 70 } });
  });

  it("is Too early on the first Saturday, and cautious with fewer than 4", () => {
    expect(judgeDay(orders, days, { at: "2027-02-06" }).headline).toMatchObject({ verdict: "tooEarly", reason: "noHistory" });
    expect(judgeDay(orders, days, { at: "2027-02-13" }).headline).toMatchObject({ reason: "withinSameDay" });
    expect(judgeDay(orders, days, { at: "2027-02-27" }).headline.notes).toContainEqual({ key: "typicalShortDays", values: { count: 3 } });
  });
});

describe("notes and guard rails", () => {
  it("a covered week with a short test window carries a footnote", () => {
    const s = { ...open, exclusions: [{ startsAt: "2027-02-09T10:00:00+03:00", endsAt: "2027-02-09T12:00:00+03:00" }] };
    const j = judgeWeek(orders, counts(FEB, [20, 36], "web", s));
    expect(j.headline).toMatchObject({ verdict: "better" });
    expect(j.headline.notes).toContainEqual({ key: "testWindow", values: { duration: 120 } });
  });

  it("a possible tracking gap is withheld until confirmed", () => {
    const s = { ...open, possibleGapDays: ["2027-02-10"] };
    expect(judgeWeek(orders, counts(FEB, [20, 36], "web", s)).headline).toMatchObject({ verdict: null, reason: "possibleGap" });
  });

  it("refuses a covered week with no measurement, or the wrong kind of measurement", () => {
    expect(() => judgeWeek(orders, weeks(FEB, [count(20), null]))).toThrow();
    expect(() => judgeWeek(confirmTime, counts(FEB, [20, 36]))).toThrow();
  });

  it("pickTypical needs at least 2 covered weeks", () => {
    expect(pickTypical(counts(FEB, [20]))).toBeNull();
    expect(pickTypical(counts(FEB, [20, 22]))).toMatchObject({ value: 21, count: 2 });
  });
});
