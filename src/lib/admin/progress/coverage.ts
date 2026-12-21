/**
 * Coverage cells per week and per day (analytics plan §3.1): never treat a gap
 * as zero.
 *
 * Every period gets a coverage state per FAMILY of metrics. Website metrics
 * depend on tracking; order and stock metrics depend on trading. Only a
 * "covered" period can be judged or feed "typical". This extends the range
 * helper `coverage()` in ../journey.ts to whole weeks and days.
 *
 * Settings come in as plain parameters (S2 reads them from the database).
 */
import {
  daysBetween, midnight, shopDateOf, toInstant, weeksBetween,
  type Period, type ShopDate,
} from "./calendar";
import type { ReasonKey, StateLabelKey, Values } from "./keys";

export type Family = "web" | "trading";

export type CoverageState =
  | "covered" | "partial" | "untracked" | "notTrading" | "beforeClean" | "expired" | "possibleGap";

/** Why a cell has its state, so the reason sentence can be exact. */
export type CoverageWhy =
  | "whole" | "future" | "noTracking" | "beforeTracking" | "excluded" | "expired"
  | "beforeClean" | "noTrading" | "beforeTrading" | "started" | "retention" | "inProgress" | "gap";

export type ExclusionWindow = { startsAt: string; endsAt: string };

export type ProgressSettings = {
  /** Data is complete up to this instant (the report's `refreshed_at`). */
  now: string;
  /** First accepted website event, or null if tracking has never run. */
  trackingSince: string | null;
  /** Website events before this were deleted (13-month retention). */
  retainedFrom?: string | null;
  /** Clean counting (slice S0a) began here: a shop date or instant. Null = not yet. */
  webCountsFrom: string | null;
  /** The Owner's trading start: a shop date or instant. Null = not trading yet. */
  tradingSince: string | null;
  /** Test windows marked by the Lead (DQ3). They show as not tracked, never zero. */
  exclusions?: readonly ExclusionWindow[];
  /** Covered days flagged by `isPossibleGapDay`. */
  possibleGapDays?: readonly ShopDate[];
  /** Flagged days the Lead has checked and confirmed as real. */
  confirmedDays?: readonly ShopDate[];
};

export type CoverageCell = Period & {
  family: Family;
  state: CoverageState;
  why: CoverageWhy;
  /** The boundary date behind the state (tracking start, trading start, …). */
  date: ShopDate | null;
  /** Minutes of test windows inside the period (a footnote when covered). */
  excludedMinutes: number;
};

/** Test windows adding up to MORE than this make the period partial (§3.1). */
export const PARTIAL_AFTER_EXCLUDED_MS = 3 * 3_600_000;

/** Total length of the windows inside [from, to), counting overlaps once. */
export function excludedWithin(from: number, to: number, windows: readonly ExclusionWindow[]): number {
  const spans = windows
    .map(w => [Math.max(from, toInstant(w.startsAt)), Math.min(to, toInstant(w.endsAt))] as const)
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  let total = 0;
  let open: [number, number] | null = null;
  for (const [a, b] of spans) {
    if (open && a <= open[1]) open[1] = Math.max(open[1], b);
    else {
      if (open) total += open[1] - open[0];
      open = [a, b];
    }
  }
  return open ? total + open[1] - open[0] : total;
}

function webCell(period: Period, s: ProgressSettings): CoverageCell {
  const start = midnight(period.start), end = midnight(period.end), now = toInstant(s.now);
  const make = (state: CoverageState, why: CoverageWhy, date: ShopDate | null = null, excludedMinutes = 0) =>
    ({ ...period, family: "web" as const, state, why, date, excludedMinutes });

  if (start >= now) return make("untracked", "future");
  if (!s.trackingSince) return make("untracked", "noTracking");
  const tracked = toInstant(s.trackingSince);
  if (tracked >= end) return make("untracked", "beforeTracking", shopDateOf(tracked));
  const retained = s.retainedFrom ? toInstant(s.retainedFrom) : -Infinity;
  if (retained >= end) return make("expired", "expired", shopDateOf(retained));

  const from = Math.max(start, tracked, retained), to = Math.min(end, now);
  const excluded = excludedWithin(from, to, s.exclusions ?? []);
  const minutes = Math.round(excluded / 60_000);
  if (excluded >= to - from) return make("untracked", "excluded", null, minutes);

  const clean = s.webCountsFrom ? toInstant(s.webCountsFrom) : null;
  if (clean === null || clean > start) {
    return make("beforeClean", "beforeClean", clean === null ? null : shopDateOf(clean), minutes);
  }
  if (tracked > start) return make("partial", "started", shopDateOf(tracked), minutes);
  if (retained > start) return make("partial", "retention", shopDateOf(retained), minutes);
  if (now < end) return make("partial", "inProgress", null, minutes);
  if (excluded > PARTIAL_AFTER_EXCLUDED_MS) return make("partial", "excluded", null, minutes);

  const confirmed = new Set(s.confirmedDays ?? []);
  const gap = (s.possibleGapDays ?? []).filter(d => d >= period.start && d < period.end && !confirmed.has(d)).sort()[0];
  if (gap) return make("possibleGap", "gap", gap, minutes);
  return make("covered", "whole", null, minutes);
}

function tradingCell(period: Period, s: ProgressSettings): CoverageCell {
  const start = midnight(period.start), end = midnight(period.end), now = toInstant(s.now);
  const make = (state: CoverageState, why: CoverageWhy, date: ShopDate | null = null) =>
    ({ ...period, family: "trading" as const, state, why, date, excludedMinutes: 0 });

  if (start >= now) return make("untracked", "future");
  if (!s.tradingSince) return make("notTrading", "noTrading");
  const trading = toInstant(s.tradingSince);
  if (trading >= end) return make("notTrading", "beforeTrading", shopDateOf(trading));
  if (trading > start) return make("partial", "started", shopDateOf(trading));
  if (now < end) return make("partial", "inProgress");
  return make("covered", "whole");
}

export function coverageCell(period: Period, family: Family, settings: ProgressSettings): CoverageCell {
  return family === "web" ? webCell(period, settings) : tradingCell(period, settings);
}

/** One cell per Monday-start week touching `from`…`to` (inclusive), oldest first. */
export function weekCells(from: ShopDate, to: ShopDate, family: Family, settings: ProgressSettings): CoverageCell[] {
  return weeksBetween(from, to).map(p => coverageCell(p, family, settings));
}

/** One cell per day from `from` to `to` inclusive, oldest first. */
export function dayCells(from: ShopDate, to: ShopDate, family: Family, settings: ProgressSettings): CoverageCell[] {
  return daysBetween(from, to).map(p => coverageCell(p, family, settings));
}

/** Can this period be judged and used in "typical"? Only when fully covered. */
export function judgeable(cell: CoverageCell): boolean {
  return cell.state === "covered";
}

/** Does the screen show a number for this state (possibly greyed or footnoted)? */
export function showsNumber(state: CoverageState): boolean {
  return state === "covered" || state === "partial" || state === "beforeClean" || state === "possibleGap";
}

/**
 * The number to display for a period. A period with no data returns null, so a
 * chart draws a gap and a table shows "Not tracked": NEVER zero, even when the
 * database row says 0.
 */
export function shownValue(cell: CoverageCell, raw: number | null): number | null {
  return showsNumber(cell.state) ? raw : null;
}

/**
 * A covered day looks like a tracking gap when it recorded zero visits while
 * storefront orders arrived, or zero visits when a typical same weekday has 20
 * or more (§3.1). The caller passes flagged days back in `possibleGapDays`.
 */
export function isPossibleGapDay(day: { visits: number; storefrontOrders: number; typicalVisits: number | null }): boolean {
  return day.visits === 0 && (day.storefrontOrders > 0 || (day.typicalVisits ?? 0) >= 20);
}

export function stateLabelKey(cell: Pick<CoverageCell, "state" | "grain">): StateLabelKey {
  return cell.state === "partial" && cell.grain === "day" ? "partialDay" : cell.state;
}

/** The reason a period gets no verdict, or null when it is covered. */
export function coverageReason(cell: CoverageCell): { reason: ReasonKey; values: Values } | null {
  const date = cell.date ?? "";
  switch (cell.why) {
    case "whole": return null;
    case "future": return { reason: "notStarted", values: {} };
    case "noTracking": return { reason: "notTrackedYet", values: {} };
    case "beforeTracking": return { reason: "notTracked", values: { date } };
    case "excluded":
      return cell.state === "untracked"
        ? { reason: "excludedWindow", values: {} }
        : { reason: "partialExcluded", values: { duration: cell.excludedMinutes } };
    case "expired": return { reason: "expired", values: {} };
    case "beforeClean": return { reason: "beforeClean", values: {} };
    case "noTrading": return { reason: "notTradingYet", values: {} };
    case "beforeTrading": return { reason: "notTrading", values: { date } };
    case "started": return { reason: "partialStart", values: { date } };
    case "retention": return { reason: "partialRetention", values: { date } };
    case "inProgress": return { reason: "inProgress", values: {} };
    case "gap": return { reason: "possibleGap", values: {} };
  }
}
