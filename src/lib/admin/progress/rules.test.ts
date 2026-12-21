import { describe, expect, it } from "vitest";
import { combineSamples, compareSamples, median, typicalSample, type Sample } from "./rules";
import { toJudgement, type Metric } from "./verdict";

/*
 * Analytics plan §3.2: minimum samples and the "normal wobble" band.
 * Every worked example in §3.2 (and the example reasons in §3.3) is here.
 */

const count = (value: number): Sample => ({ kind: "count", value });
const rate = (hits: number, total: number): Sample => ({ kind: "rate", hits, total });
const time = (minutes: number, n = 12): Sample => ({ kind: "medianTime", minutes, n });
const avg = (tzs: number, n = 12): Sample => ({ kind: "averageMoney", tzs, n });
const money = (tzs: number, n = 20): Sample => ({ kind: "moneyTotal", tzs, n });

const orders: Metric = { kind: "count", better: "higher" };
const failedDeliveries: Metric = { kind: "count", better: "lower" };
const conversion: Metric = { kind: "rate", better: "higher" };
const cancellation: Metric = { kind: "rate", better: "lower" };
const deliverySuccess: Metric = { kind: "rate", better: "higher" };
const confirmTime: Metric = { kind: "medianTime", better: "lower" };
const aov: Metric = { kind: "averageMoney", better: "higher" };
const sales: Metric = { kind: "moneyTotal", better: "higher" };

/** Judge `current` against `before`, as the week-on-week comparison would. */
const judge = (metric: Metric, before: Sample, current: Sample) =>
  toJudgement(metric, compareSamples(current, before), "previous");
const verdict = (metric: Metric, before: Sample, current: Sample) => judge(metric, before, current).verdict;

describe("counts: enough when the larger value is ≥ 10; real when the gap ≥ 2√(a+b) and ≥ 10%", () => {
  it("§3.2: 20 orders then 26 is Same (normal wobble); 20 then 36 is Better", () => {
    expect(judge(orders, count(20), count(26))).toMatchObject({
      verdict: "same", reason: "withinPrevious", values: { value: 26, previous: 20 }, direction: "up",
    });
    expect(judge(orders, count(20), count(36))).toMatchObject({
      verdict: "better", reason: "abovePrevious", values: { value: 36, previous: 20 }, direction: "up",
    });
  });

  it("§3.2: 4 orders to 6 is +50% but not news: Too early, the larger value must reach 10", () => {
    expect(judge(orders, count(4), count(6))).toMatchObject({
      verdict: "tooEarly", reason: "tooFewCount", values: { count: 6, needed: 10 },
    });
  });

  it("F1/S4: a move from 2 to 5 orders reads Too early, never ▲150%", () => {
    expect(verdict(orders, count(2), count(5))).toBe("tooEarly");
  });

  it("§3.3: 46 against a typical 28 is Better; 31 against 28 is Same", () => {
    expect(verdict(orders, count(28), count(46))).toBe("better");
    expect(verdict(orders, count(28), count(31))).toBe("same");
  });

  it("the wobble line is exactly 2 × √(a + b): 20→34 is Same, 20→35 is Better", () => {
    expect(verdict(orders, count(20), count(34))).toBe("same"); // gap 14 < 2√54 ≈ 14.7
    expect(verdict(orders, count(20), count(35))).toBe("better"); // gap 15 ≥ 2√55 ≈ 14.8
  });

  it("a real change must also be at least 10%: 10,000 → 10,500 visits is Same", () => {
    expect(verdict(orders, count(10_000), count(10_500))).toBe("same"); // far past 2√(a+b), but +5%
    expect(verdict(orders, count(10_000), count(11_000))).toBe("better"); // +10% exactly
  });

  it("a real fall is Worse when higher is better, and Better when lower is better", () => {
    expect(judge(orders, count(36), count(20))).toMatchObject({ verdict: "worse", reason: "belowPrevious", direction: "down" });
    expect(judge(failedDeliveries, count(36), count(20))).toMatchObject({ verdict: "better", reason: "belowPrevious", direction: "down" });
    expect(judge(failedDeliveries, count(10), count(30))).toMatchObject({ verdict: "worse", reason: "abovePrevious", direction: "up" });
  });
});

describe("rates: ≥ 30 in each denominator, ≥ 5 expected of the rarer outcome; real when z ≥ 2 and ≥ 10%", () => {
  it("§3.2: with about 300 visits a week, conversion must move from 2% to about 5% to be Better", () => {
    expect(verdict(conversion, rate(6, 300), rate(12, 300))).toBe("same"); // 2% → 4%: doubled, still wobble
    expect(verdict(conversion, rate(6, 300), rate(15, 300))).toBe("same"); // 2% → 5%: z ≈ 1.999, just short
    expect(verdict(conversion, rate(6, 300), rate(16, 300))).toBe("better"); // 2% → 5.3%: z ≈ 2.17
  });

  it("each period needs at least 30 in the denominator", () => {
    expect(judge(conversion, rate(3, 25), rate(9, 300))).toMatchObject({
      verdict: "tooEarly", reason: "tooFewBase", values: { count: 25, needed: 30 },
    });
  });

  it("at least 5 expected of the rarer outcome: orders, for conversion", () => {
    expect(judge(conversion, rate(1, 300), rate(2, 300))).toMatchObject({
      verdict: "tooEarly", reason: "tooFewEvents", values: { needed: 5 },
    });
  });

  it("at least 5 expected of the rarer outcome: failures, for delivery success", () => {
    // 38 and 39 successes out of 40 is plenty of successes, but failures are the rarer outcome.
    expect(judge(deliverySuccess, rate(38, 40), rate(39, 40)).reason).toBe("tooFewEvents");
  });

  it("the relative change must be at least 10%, even when z ≥ 2", () => {
    expect(verdict(conversion, rate(2000, 10_000), rate(2150, 10_000))).toBe("same"); // z ≈ 2.6, +7.5%
  });

  it("lower is better: cancellation rate 5% → 20% is Worse, 20% → 5% is Better", () => {
    expect(judge(cancellation, rate(5, 100), rate(20, 100))).toMatchObject({ verdict: "worse", direction: "up" });
    expect(judge(cancellation, rate(20, 100), rate(5, 100))).toMatchObject({ verdict: "better", direction: "down" });
  });

  it("rates are passed on as 0–1 fractions", () => {
    expect(judge(conversion, rate(6, 300), rate(16, 300)).values).toEqual({ value: 16 / 300, previous: 0.02 });
  });
});

describe("median times: ≥ 10 orders each; real when ≥ 20% and ≥ 10 minutes (lower is better)", () => {
  it("§3.3: median time to confirm 74 min against a typical 35 is Worse", () => {
    expect(judge(confirmTime, time(35), time(74))).toMatchObject({ verdict: "worse", reason: "abovePrevious", direction: "up" });
  });

  it("W1: time to confirm 22 min against 34 is Better (lower is better)", () => {
    expect(judge(confirmTime, time(34), time(22))).toMatchObject({ verdict: "better", reason: "belowPrevious", direction: "down" });
  });

  it("must move at least 10 minutes: 30 → 38 min (+27%) is Same", () => {
    expect(verdict(confirmTime, time(30), time(38))).toBe("same");
  });

  it("must move at least 20%: 60 → 71 min (+11 min, +18%) is Same", () => {
    expect(verdict(confirmTime, time(60), time(71))).toBe("same");
  });

  it("needs at least 10 orders in each period, with singular and plural reasons", () => {
    expect(judge(confirmTime, time(35, 9), time(74, 30))).toMatchObject({
      verdict: "tooEarly", reason: "tooFewOrdersMany", values: { count: 9, needed: 10 },
    });
    expect(judge(confirmTime, time(35, 30), time(74, 1)).reason).toBe("tooFewOrdersOne");
    expect(judge(confirmTime, time(35, 30), { kind: "medianTime", minutes: null, n: 0 }).reason).toBe("tooFewOrdersNone");
  });

  it("gives 0, 1 and many their own reasons, so nothing reads 'Only 0'", () => {
    const none = { kind: "medianTime", minutes: null, n: 0 } as const;
    expect([0, 1, 5].map(n => judge(confirmTime, time(35, 30), n ? time(40, n) : none).reason))
      .toEqual(["tooFewOrdersNone", "tooFewOrdersOne", "tooFewOrdersMany"]);
    expect([0, 1, 6].map(n => judge(orders, count(0), count(n)).reason))
      .toEqual(["tooFewCountNone", "tooFewCount", "tooFewCount"]); // "Only 1 so far" needs no noun
    expect([0, 1, 25].map(n => judge(conversion, rate(9, 300), rate(0, n)).reason))
      .toEqual(["tooFewBaseNone", "tooFewBase", "tooFewBase"]);
    expect(judge(orders, count(0), count(0)).values).toEqual({ count: 0, needed: 10 });
  });

  it("quotes this week's own count when this week is the short one, so the reason matches the number shown", () => {
    // This week: 2 timed orders. The week before: none. The reason says 2, not 0.
    expect(judge(confirmTime, { kind: "medianTime", minutes: null, n: 0 }, time(816, 2)).values).toEqual({ count: 2, needed: 10 });
    expect(judge(conversion, rate(0, 0), rate(1, 12)).values).toEqual({ count: 12, needed: 30 });
    // When this week has enough, the comparison's shortfall is quoted.
    expect(judge(confirmTime, time(35, 4), time(40, 30)).values).toEqual({ count: 4, needed: 10 });
  });
});

describe("average money: ≥ 10 completed orders each; real when ≥ 10% and ≥ TSh 1,000", () => {
  it("TSh 10,000 → 11,500 is Better", () => {
    expect(verdict(aov, avg(10_000), avg(11_500))).toBe("better");
  });
  it("TSh 5,000 → 5,800 is Same: +16% but under TSh 1,000", () => {
    expect(verdict(aov, avg(5_000), avg(5_800))).toBe("same");
  });
  it("TSh 20,000 → 21,500 is Same: TSh 1,500 but only +7.5%", () => {
    expect(verdict(aov, avg(20_000), avg(21_500))).toBe("same");
  });
  it("under 10 completed orders is Too early", () => {
    expect(judge(aov, avg(10_000, 8), avg(20_000)).reason).toBe("tooFewOrdersMany");
  });
});

describe("money totals: ≥ 10 completed orders each; real when ≥ 15%", () => {
  it("TSh 1,000,000 → 1,150,000 (+15%) is Better; → 1,140,000 is Same", () => {
    expect(verdict(sales, money(1_000_000), money(1_150_000))).toBe("better");
    expect(verdict(sales, money(1_000_000), money(1_140_000))).toBe("same");
  });
  it("a 20% fall is Worse", () => {
    expect(verdict(sales, money(1_000_000), money(800_000))).toBe("worse");
  });
  it("under 10 completed orders is Too early", () => {
    expect(judge(sales, money(1_000_000, 6), money(3_000_000)).values).toEqual({ count: 6, needed: 10 });
  });
});

describe("helpers", () => {
  it("refuses to compare different kinds of number", () => {
    expect(() => compareSamples(count(5), rate(1, 2))).toThrow();
  });

  it("adds periods for the 4-week window, but never adds medians", () => {
    expect(combineSamples([count(2), count(3), count(5)])).toEqual(count(10));
    expect(combineSamples([rate(1, 30), rate(2, 40)])).toEqual(rate(3, 70));
    expect(combineSamples([avg(10_000, 10), avg(20_000, 30)])).toEqual(avg(17_500, 40));
    expect(combineSamples([money(100, 1), money(200, 2)])).toEqual(money(300, 3));
    expect(combineSamples([time(30), time(40)])).toBeNull();
  });

  it("median is the middle value, or the mean of the two middle values", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([27, 30, 29, 28])).toBe(28.5);
  });

  it("typical is one representative period: median value with the median sample size", () => {
    expect(typicalSample([count(26), count(28), count(28), count(30)])).toEqual(count(28));
    const typical = typicalSample([rate(6, 300), rate(9, 300), rate(12, 300), rate(3, 100)]);
    expect(typical).toMatchObject({ kind: "rate", total: 300 });
    expect((typical as { hits: number }).hits).toBeCloseTo(9);
    // A rate with no denominator has no value and is skipped.
    const skipped = typicalSample([rate(0, 0), rate(3, 30), rate(6, 30)]);
    expect(skipped).toMatchObject({ kind: "rate", total: 30 });
    expect((skipped as { hits: number }).hits).toBeCloseTo(4.5);
  });
});
