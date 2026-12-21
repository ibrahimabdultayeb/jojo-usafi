/**
 * Records and streaks (analytics plan F9, slice S11), as plain data.
 *
 * Pure: no React, no database. Built from S2's live weekly and daily rows:
 * - a RECORD is the best fully counted week, or day, of a headline measure.
 *   Nothing is a record until its family (orders, website) has 4 counted
 *   weeks, so the first weeks are never "records" by default. A rate or a
 *   median time also needs S1's minimum sample, and a zero is never a "best";
 * - a STREAK counts periods in a row that keep a good habit. A period that was
 *   not counted (not tracked, partial, possible gap) PAUSES it: it neither
 *   extends nor breaks the streak. A period still in progress is not judged yet;
 * - money records exist only for roles that may see money AND only when the
 *   database returned money. Order staff never receive one.
 */
import type { ProgressRow } from "@/lib/admin/progress";
import {
  daysBetween, judgeable, pickTypical, RULES, shopDateOf, toInstant, valueOf, weekStart, weeksBetween,
  type CoverageCell, type Entry, type Family, type Grain, type MetricKind, type Sample, type ShopDate,
} from "@/lib/admin/progress/index";
import { can, type Role } from "@/lib/admin/permissions";
import { headlineIds, SPECS, type MetricId, type Unit } from "./scorecard-model";

/** Plan F9: records (and streaks) start only after this many counted weeks. */
export const RECORD_WEEKS = 4;
/** S2's limits on one read. Beyond them records cover the most recent span only. */
export const MAX_WEEKS = 104;
export const MAX_DAYS = 730;

export type Best = {
  start: ShopDate;
  value: number;
  /** The latest counted period set it, beating at least 4 counted weeks (or 28 days) before it. */
  fresh: boolean;
};
export type RecordRow = { id: MetricId; unit: Unit; family: Family; week: Best | null; day: Best | null };

/** `to` is the start of the run's last period. `paused` counts periods inside it that were not counted. */
export type Run = { length: number; from: ShopDate; to: ShopDate; paused: number };
export type StreakId = "ordersTypical" | "visitsTypical" | "deliveries" | "stock";
export type Streak = { id: StreakId; grain: Grain; family: Family; current: Run | null; longest: Run | null };

export type Records = {
  /** Counted weeks so far, per family. */
  counted: Record<Family, number>;
  ready: Record<Family, boolean>;
  /** Only for ready families. */
  rows: RecordRow[];
  streaks: Streak[];
  finance: boolean;
};

type Spec = {
  id: MetricId; group: string; kind: MetricKind; better: "higher" | "lower"; unit: Unit;
  entry: (row: ProgressRow) => Entry | null | undefined;
};
const specOf = (id: MetricId) => (SPECS as readonly Spec[]).find(s => s.id === id)!;
const familyOf = (spec: Spec): Family => spec.group === "website" ? "web" : "trading";

/**
 * Enough behind a value for it to stand as a record: S1's minimum sample for
 * rates, median times and averages. A zero is never a "best" of a higher-is-better measure.
 */
export function recordable(sample: Sample, better: "higher" | "lower"): boolean {
  const value = valueOf(sample);
  if (value === null || (better === "higher" && value <= 0)) return false;
  switch (sample.kind) {
    case "rate": return sample.total >= RULES.rate.minTotal;
    case "medianTime": return sample.n >= RULES.medianTime.minN;
    case "averageMoney": return sample.n >= RULES.averageMoney.minN;
    case "count": case "moneyTotal": return true;
  }
}

/** Fully counted weeks per family. Only these can hold records, set "typical" or open the records. */
export function countedWeeks(weeks: readonly ProgressRow[]): Record<Family, number> {
  return {
    trading: weeks.filter(r => judgeable(r.coverage.trading)).length,
    web: weeks.filter(r => judgeable(r.coverage.web)).length,
  };
}

/** The best counted period, oldest first; a tie stays with the period that set it first. */
function best(rows: readonly ProgressRow[], spec: Spec, family: Family, freshAfter: number): Best | null {
  let top: { start: ShopDate; value: number; before: number } | null = null;
  let seen = 0;
  let latest: ShopDate | null = null;
  for (const row of rows) {
    if (!judgeable(row.coverage[family])) continue;
    const entry = spec.entry(row);
    if (entry?.sample && judgeable(entry.cell) && recordable(entry.sample, spec.better)) {
      const value = valueOf(entry.sample)!;
      if (!top || (spec.better === "higher" ? value > top.value : value < top.value)) top = { start: row.start, value, before: seen };
    }
    seen++;
    latest = row.start;
  }
  return top && { start: top.start, value: top.value, fresh: top.start === latest && top.before >= freshAfter };
}

export type Step = "extend" | "break" | "pause" | "skip";

/**
 * Current and longest runs of "extend", oldest first. "pause" (a period that
 * was not counted) neither extends nor breaks a run; "skip" (nothing to judge,
 * or not finished yet) is ignored. A tie for longest goes to the latest run.
 */
export function streak(steps: readonly { start: ShopDate; step: Step }[]): { current: Run | null; longest: Run | null } {
  let run: Run | null = null;
  let longest: Run | null = null;
  let waiting = 0;
  for (const { start, step } of steps) {
    if (step === "skip") continue;
    if (step === "pause") { if (run) waiting++; continue; }
    if (step === "break") { run = null; waiting = 0; continue; }
    run = run
      ? { length: run.length + 1, from: run.from, to: start, paused: run.paused + waiting }
      : { length: 1, from: start, to: start, paused: 0 };
    waiting = 0;
    if (!longest || run.length >= longest.length) longest = run;
  }
  return { current: run && { ...run, paused: run.paused + waiting }, longest };
}

/** Not judged yet: the period is still running (or has not started). Never a pause. */
const unfinished = (cell: CoverageCell) => cell.why === "inProgress" || cell.why === "future";

function judge(row: ProgressRow, family: Family, test: () => Step): { start: ShopDate; step: Step } {
  const cell = row.coverage[family];
  const step = unfinished(cell) ? "skip" : !judgeable(cell) ? "pause" : test();
  return { start: row.start, step };
}

/**
 * Weeks at or above "typical": S1's median of the counted weeks before, used
 * only once 4 counted weeks precede the week judged.
 */
function typicalSteps(weeks: readonly ProgressRow[], pick: (row: ProgressRow) => Entry, family: Family) {
  const history: Entry[] = [];
  return weeks.map(row => judge(row, family, () => {
    const entry = pick(row);
    const value = entry.sample ? valueOf(entry.sample) : null;
    if (value === null) return "pause";
    const typical = history.length >= RECORD_WEEKS ? pickTypical(history) : null;
    history.push(entry);
    return !typical ? "skip" : value >= typical.value ? "extend" : "break";
  }));
}

/**
 * Every order sent out that day was delivered first time. Days without
 * deliveries are skipped. S2 counts an order still on the road as not (yet)
 * delivered first time, so the last finished day is judged only once the day
 * after it is over: an order still out is not a miss.
 */
function deliverySteps(days: readonly ProgressRow[]) {
  const finished = days.filter(r => !unfinished(r.coverage.trading));
  const settling = finished.length ? finished[finished.length - 1].start : null;
  return days.map(row => judge(row, "trading", () => {
    const s = row.firstTimeDelivery.sample;
    if (row.start === settling || s?.kind !== "rate" || s.total === 0) return "skip";
    return s.hits === s.total ? "extend" : "break";
  }));
}

/** None of the top 20 sellers (S2's stock-out measure) was out of stock that day. */
function stockSteps(days: readonly ProgressRow[]) {
  return days.map(row => judge(row, "trading", () => {
    const s = row.stockOutDays.sample;
    return s?.kind !== "count" ? "pause" : s.value === 0 ? "extend" : "break";
  }));
}

/**
 * Records and streaks so far. `weeks` and `days` are S2's contiguous,
 * oldest-first rows reaching back to when counting began (see `recordSpan`).
 */
export function buildRecords({ weeks, days, role }: {
  weeks: readonly ProgressRow[]; days: readonly ProgressRow[]; role: Role;
}): Records {
  const finance = can(role, "analytics.view") && [...weeks, ...days].every(r => r.money !== undefined);
  const counted = countedWeeks(weeks);
  const ready = { trading: counted.trading >= RECORD_WEEKS, web: counted.web >= RECORD_WEEKS };

  const rows = headlineIds(finance).map(specOf).filter(spec => ready[familyOf(spec)]).map(spec => {
    const family = familyOf(spec);
    return {
      id: spec.id, unit: spec.unit, family,
      week: best(weeks, spec, family, RECORD_WEEKS),
      day: best(days, spec, family, RECORD_WEEKS * 7),
    };
  });

  const streaks: Streak[] = [];
  const add = (id: StreakId, grain: Grain, family: Family, steps: { start: ShopDate; step: Step }[]) => {
    if (ready[family]) streaks.push({ id, grain, family, ...streak(steps) });
  };
  add("ordersTypical", "week", "trading", typicalSteps(weeks, r => r.completedOrders, "trading"));
  add("visitsTypical", "week", "web", typicalSteps(weeks, r => r.visits, "web"));
  add("deliveries", "day", "trading", deliverySteps(days));
  add("stock", "day", "trading", stockSteps(days));
  return { counted, ready, rows, streaks, finance };
}

/** When website counting really began: the later of tracking and the clean-counting date. */
function webStart(s: ProgressRow["settings"]): number | null {
  if (!s.webCountsFrom || !s.trackingSince) return null;
  return Math.max(toInstant(s.webCountsFrom), toInstant(s.trackingSince));
}

/**
 * How many weeks and days to read so records cover everything counted so far,
 * within S2's limits. Null when neither trading nor clean website counting has begun.
 */
export function recordSpan(s: ProgressRow["settings"]): { weeks: number; days: number } | null {
  const starts = [s.tradingSince ? toInstant(s.tradingSince) : null, webStart(s)].filter((x): x is number => x !== null);
  if (!starts.length) return null;
  const first = shopDateOf(Math.min(...starts));
  const today = shopDateOf(s.now);
  if (first > today) return null;
  return {
    weeks: Math.min(weeksBetween(weekStart(first), today).length, MAX_WEEKS),
    days: Math.min(daysBetween(first, today).length, MAX_DAYS),
  };
}
