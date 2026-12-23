/**
 * Minimum samples and the "normal wobble" band (analytics plan §3.2).
 *
 * With small numbers, change is mostly luck. A comparison counts only when
 * (a) there is enough data and (b) the change is bigger than normal
 * week-to-week wobble. Every threshold below is quoted from §3.2.
 */

export type MetricKind = "count" | "rate" | "medianTime" | "averageMoney" | "moneyTotal";

/** One period's measurement, with the sample size the rules need. */
export type Sample =
  /** Orders, completed orders, visits, new buyers, units, stock-out days. */
  | { kind: "count"; value: number }
  /** hits ÷ total, e.g. sessions with an order ÷ sessions. */
  | { kind: "rate"; hits: number; total: number }
  /** A median duration in minutes over `n` orders (null when n is 0). */
  | { kind: "medianTime"; minutes: number | null; n: number }
  /** An average in whole TZS over `n` completed orders (null when n is 0). */
  | { kind: "averageMoney"; tzs: number | null; n: number }
  /** A money total in whole TZS from `n` completed orders. */
  | { kind: "moneyTotal"; tzs: number; n: number };

export const RULES = {
  count: { minLarger: 10, z: 2, minRelative: 0.1 },
  rate: { minTotal: 30, minExpected: 5, z: 2, minRelative: 0.1 },
  medianTime: { minN: 10, minRelative: 0.2, minMinutes: 10 },
  averageMoney: { minN: 10, minRelative: 0.1, minTzs: 1000 },
  moneyTotal: { minN: 10, minRelative: 0.15 },
} as const;

/** Rounding slack so "at least 10%" holds at exactly 10%. */
const EPS = 1e-9;
const atLeast = (x: number, limit: number) => x >= limit - EPS;

/** The headline number of a sample, or null when it has no denominator. */
export function valueOf(s: Sample): number | null {
  switch (s.kind) {
    case "count": return s.value;
    case "rate": return s.total > 0 ? s.hits / s.total : null;
    case "medianTime": return s.n > 0 ? s.minutes : null;
    case "averageMoney": return s.n > 0 ? s.tzs : null;
    case "moneyTotal": return s.tzs;
  }
}

export type TooEarly = {
  ok: false;
  reason: "tooFewCount" | "tooFewBase" | "tooFewEvents" | "tooFewOrders";
  count: number;
  needed: number;
};
export type Change = {
  ok: true;
  value: number;
  base: number;
  direction: "up" | "down" | "flat";
  /** Bigger than normal wobble, by the rule for this kind of number. */
  real: boolean;
  /** (value − base) ÷ base; ±Infinity when base is 0 and value is not. */
  relative: number;
};

/**
 * The sample size to quote when one side is too small: this period's own when
 * it is short (so the reason matches the number beside it), otherwise the
 * comparison's.
 */
const shortfall = (current: number, base: number, minimum: number) => current < minimum ? current : base;

function relative(value: number, base: number): number {
  if (base === 0) return value === 0 ? 0 : value > 0 ? Infinity : -Infinity;
  return (value - base) / Math.abs(base);
}

function change(value: number, base: number, real: boolean): Change {
  return {
    ok: true, value, base, real, relative: relative(value, base),
    direction: value > base ? "up" : value < base ? "down" : "flat",
  };
}

/**
 * Compare `current` against `base` (the typical value, the week before, or
 * the 4 weeks before). Returns "too early" with the shortfall, or the change
 * and whether it is real.
 */
export function compareSamples(current: Sample, base: Sample): TooEarly | Change {
  if (current.kind !== base.kind) throw new Error(`cannot compare ${current.kind} with ${base.kind}`);

  switch (current.kind) {
    case "count": {
      const a = (base as typeof current).value, b = current.value;
      const larger = Math.max(a, b);
      if (larger < RULES.count.minLarger) {
        return { ok: false, reason: "tooFewCount", count: larger, needed: RULES.count.minLarger };
      }
      const gap = Math.abs(b - a);
      const real = atLeast(gap, RULES.count.z * Math.sqrt(a + b))
        && atLeast(Math.abs(relative(b, a)), RULES.count.minRelative);
      return change(b, a, real);
    }

    case "rate": {
      const p = base as typeof current;
      const smaller = Math.min(p.total, current.total);
      if (smaller < RULES.rate.minTotal) {
        return { ok: false, reason: "tooFewBase", count: shortfall(current.total, p.total, RULES.rate.minTotal), needed: RULES.rate.minTotal };
      }
      // "At least 5 expected of the rarer outcome" in each period, under the
      // pooled rate (the usual condition for a two-proportion test).
      const pooled = (p.hits + current.hits) / (p.total + current.total);
      const expected = smaller * Math.min(pooled, 1 - pooled);
      if (expected < RULES.rate.minExpected) {
        return { ok: false, reason: "tooFewEvents", count: Math.floor(expected), needed: RULES.rate.minExpected };
      }
      const p1 = p.hits / p.total, p2 = current.hits / current.total;
      const z = (p2 - p1) / Math.sqrt(pooled * (1 - pooled) * (1 / p.total + 1 / current.total));
      const real = atLeast(Math.abs(z), RULES.rate.z) && atLeast(Math.abs(relative(p2, p1)), RULES.rate.minRelative);
      return change(p2, p1, real);
    }

    case "medianTime": {
      const p = base as typeof current;
      const n = Math.min(p.n, current.n);
      if (n < RULES.medianTime.minN || p.minutes == null || current.minutes == null) {
        return { ok: false, reason: "tooFewOrders", count: shortfall(current.n, p.n, RULES.medianTime.minN), needed: RULES.medianTime.minN };
      }
      const real = atLeast(Math.abs(current.minutes - p.minutes), RULES.medianTime.minMinutes)
        && atLeast(Math.abs(relative(current.minutes, p.minutes)), RULES.medianTime.minRelative);
      return change(current.minutes, p.minutes, real);
    }

    case "averageMoney": {
      const p = base as typeof current;
      const n = Math.min(p.n, current.n);
      if (n < RULES.averageMoney.minN || p.tzs == null || current.tzs == null) {
        return { ok: false, reason: "tooFewOrders", count: shortfall(current.n, p.n, RULES.averageMoney.minN), needed: RULES.averageMoney.minN };
      }
      const real = atLeast(Math.abs(current.tzs - p.tzs), RULES.averageMoney.minTzs)
        && atLeast(Math.abs(relative(current.tzs, p.tzs)), RULES.averageMoney.minRelative);
      return change(current.tzs, p.tzs, real);
    }

    case "moneyTotal": {
      const p = base as typeof current;
      const n = Math.min(p.n, current.n);
      if (n < RULES.moneyTotal.minN) {
        return { ok: false, reason: "tooFewOrders", count: shortfall(current.n, p.n, RULES.moneyTotal.minN), needed: RULES.moneyTotal.minN };
      }
      const real = atLeast(Math.abs(relative(current.tzs, p.tzs)), RULES.moneyTotal.minRelative);
      return change(current.tzs, p.tzs, real);
    }
  }
}

/**
 * Add several periods into one, for the 4-week window. Medians cannot be
 * added honestly, so a median time returns null: its caller must supply the
 * 4-week median from the database instead.
 */
export function combineSamples(samples: readonly Sample[]): Sample | null {
  if (!samples.length) return null;
  const kind = samples[0].kind;
  if (samples.some(s => s.kind !== kind)) throw new Error("cannot combine different kinds of sample");
  const sum = (pick: (s: Sample) => number) => samples.reduce((t, s) => t + pick(s), 0);
  switch (kind) {
    case "count": return { kind, value: sum(s => (s as { value: number }).value) };
    case "rate": return {
      kind, hits: sum(s => (s as { hits: number }).hits), total: sum(s => (s as { total: number }).total),
    };
    case "averageMoney": {
      const list = samples as Extract<Sample, { kind: "averageMoney" }>[];
      const n = list.reduce((t, s) => t + s.n, 0);
      const total = list.reduce((t, s) => t + (s.tzs ?? 0) * s.n, 0);
      return { kind, n, tzs: n > 0 ? Math.round(total / n) : null };
    }
    case "moneyTotal": return {
      kind, tzs: sum(s => (s as { tzs: number }).tzs), n: sum(s => (s as { n: number }).n),
    };
    case "medianTime": return null;
  }
}

/** The middle value; the mean of the two middle values for an even count. */
export function median(values: readonly number[]): number {
  if (!values.length) throw new Error("median of nothing");
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * The "typical" sample built from several periods (§3.4): the median of each
 * period's value, with the median sample size, so the rules treat typical as
 * one representative period. Periods with no value (no denominator) are skipped.
 */
export function typicalSample(samples: readonly Sample[]): Sample | null {
  const usable = samples.filter(s => valueOf(s) != null);
  if (!usable.length) return null;
  const kind = usable[0].kind;
  const mid = (pick: (s: Sample) => number) => median(usable.map(pick));
  switch (kind) {
    case "count": return { kind, value: mid(s => valueOf(s)!) };
    case "rate": {
      const total = mid(s => (s as { total: number }).total);
      return { kind, total, hits: mid(s => valueOf(s)!) * total };
    }
    case "medianTime": return { kind, minutes: mid(s => valueOf(s)!), n: mid(s => (s as { n: number }).n) };
    case "averageMoney": return { kind, tzs: mid(s => valueOf(s)!), n: mid(s => (s as { n: number }).n) };
    case "moneyTotal": return { kind, tzs: mid(s => valueOf(s)!), n: mid(s => (s as { n: number }).n) };
  }
}
