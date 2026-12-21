/**
 * The verdict and its reason (analytics plan §3.3) against "typical" (§3.4).
 *
 *   Better · Same · Worse · Too early to tell
 *
 * plus a reason KEY and raw values the screen translates (see keys.ts). A
 * period that is not fully covered gets NO verdict (null) and a coverage
 * reason instead: a gap is never judged, and never compared as zero.
 *
 * Headline = against the typical week when one exists, otherwise against the
 * week before. Both comparisons are always returned. When a single week is too
 * small to judge, the headline widens automatically to the last 4 weeks
 * against the 4 weeks before.
 */
import { addDays, weekday, weekStart, type Grain, type ShopDate } from "./calendar";
import { coverageReason, judgeable, shownValue, type CoverageCell, type CoverageState } from "./coverage";
import { holidaysIn } from "./holidays";
import type { Note, NoteKey, ReasonKey, Values, Verdict } from "./keys";
import { combineSamples, compareSamples, typicalSample, valueOf, type Change, type MetricKind, type Sample, type TooEarly } from "./rules";

/** Which way is good. Orders: higher. Time to confirm, failed deliveries: lower. */
export type Better = "higher" | "lower";
export type Metric = { kind: MetricKind; better: Better };

/** One period of one metric: its coverage cell and its measurement. */
export type Entry = { cell: CoverageCell; sample: Sample | null };

/** Typical = median of this many most recent covered periods (§3.4). */
export const TYPICAL_SIZE = 4;
/** Fewer covered periods than this: no typical value at all. */
export const TYPICAL_MIN = 2;
/** The widened window, in weeks. */
export const WIDE_WEEKS = 4;

export type Typical = {
  sample: Sample;
  value: number;
  /** How many periods it came from (2–4). Under 4 the screen says so. */
  count: number;
  /** Holiday periods left out of it. */
  holidaysLeftOut: number;
  starts: ShopDate[];
};

export type Against = "typical" | "previous" | "sameDay" | "fourWeeks";

export type Judgement = {
  /** null = this period cannot be judged; `reason` says why. */
  verdict: Verdict | null;
  reason: ReasonKey;
  values: Values;
  against: Against | null;
  /** The number's direction, for the arrow. Green/amber comes from `verdict`. */
  direction: "up" | "down" | "flat" | null;
  notes: Note[];
};

export type PeriodJudgement = {
  grain: Grain;
  start: ShopDate;
  state: CoverageState;
  /** The number to show; null draws "Not tracked" / a gap, never zero. */
  shown: number | null;
  /** The previous period's number to show, on the same terms. */
  previous: number | null;
  typical: Typical | null;
  headline: Judgement;
  vsTypical: Judgement | null;
  vsPrevious: Judgement | null;
};

const isHoliday = (cell: CoverageCell) => holidaysIn(cell.start, cell.end).length > 0;

/**
 * The typical value from the periods BEFORE the one being judged: the median of
 * the 4 most recent covered ones. Holiday periods are left out whenever at
 * least 2 non-holiday covered periods remain. Under 2: no typical value.
 */
export function pickTypical(history: readonly Entry[], size = TYPICAL_SIZE): Typical | null {
  const covered = history
    .filter(e => judgeable(e.cell) && e.sample != null && valueOf(e.sample) != null)
    .sort((a, b) => b.cell.start.localeCompare(a.cell.start))
    .slice(0, size);
  const plain = covered.filter(e => !isHoliday(e.cell));
  const used = plain.length >= TYPICAL_MIN ? plain : covered;
  if (used.length < TYPICAL_MIN) return null;
  const sample = typicalSample(used.map(e => e.sample!))!;
  return {
    sample, value: valueOf(sample)!, count: used.length,
    holidaysLeftOut: covered.length - used.length, starts: used.map(e => e.cell.start),
  };
}

function holidayNotes(cell: CoverageCell, before: boolean): Note[] {
  const notes: Note[] = [];
  const seen = new Set<string>();
  for (const h of holidaysIn(cell.start, cell.end)) {
    const key = (before ? `${h.note}Before` : h.note) as NoteKey;
    const id = key + (h.note === "holiday" ? h.id : "");
    if (seen.has(id)) continue;
    seen.add(id);
    notes.push({ key, values: h.note === "holiday" ? { holiday: h.id } : {} });
  }
  return notes;
}

function ownNotes(cell: CoverageCell): Note[] {
  const notes = holidayNotes(cell, false);
  if (cell.excludedMinutes > 0 && cell.state === "covered") {
    notes.push({ key: "testWindow", values: { duration: cell.excludedMinutes } });
  }
  return notes;
}

function typicalNotes(typical: Typical, grain: Grain): Note[] {
  const notes: Note[] = [];
  if (typical.count < TYPICAL_SIZE) {
    notes.push({ key: grain === "week" ? "typicalShortWeeks" : "typicalShortDays", values: { count: typical.count } });
  }
  if (typical.holidaysLeftOut > 0) notes.push({ key: "typicalSkipsHolidays", values: {} });
  return notes;
}

const SUFFIX = { typical: "Typical", previous: "Previous", sameDay: "SameDay", fourWeeks: "FourWeeks" } as const;

/** Turn a rules result into a verdict and reason for one comparison. */
export function toJudgement(metric: Metric, check: TooEarly | Change, against: Against, notes: Note[] = []): Judgement {
  if (!check.ok) {
    // Zero and one read as words ("No orders yet", "Only 1 order"), never "Only 0".
    const none = check.count === 0;
    const reason: ReasonKey = check.reason === "tooFewOrders"
      ? (none ? "tooFewOrdersNone" : check.count === 1 ? "tooFewOrdersOne" : "tooFewOrdersMany")
      : check.reason === "tooFewCount" && none ? "tooFewCountNone"
      : check.reason === "tooFewBase" && none ? "tooFewBaseNone"
      : check.reason;
    return { verdict: "tooEarly", reason, values: { count: check.count, needed: check.needed }, against, direction: null, notes };
  }
  const good = (check.direction === "up") === (metric.better === "higher");
  const verdict: Verdict = !check.real ? "same" : good ? "better" : "worse";
  const side = !check.real ? "within" : check.direction === "up" ? "above" : "below";
  const reason = `${side}${SUFFIX[against]}` as ReasonKey;
  const values: Values = against === "typical"
    ? { value: check.value, typical: check.base }
    : { value: check.value, previous: check.base };
  return { verdict, reason, values, against, direction: check.direction, notes };
}

function judgeCore(
  metric: Metric, current: Entry, previous: Entry | undefined, history: readonly Entry[],
  widen: (() => TooEarly | Change | null) | null,
): PeriodJudgement {
  const cell = current.cell;
  const read = (e: Entry | undefined) => e ? shownValue(e.cell, e.sample ? valueOf(e.sample) : null) : null;
  const base = { grain: cell.grain, start: cell.start, state: cell.state, shown: read(current), previous: read(previous) };

  const coverage = coverageReason(cell);
  if (coverage) {
    const headline: Judgement = {
      verdict: null, reason: coverage.reason, values: coverage.values, against: null, direction: null, notes: ownNotes(cell),
    };
    return { ...base, typical: null, headline, vsTypical: null, vsPrevious: null };
  }
  if (!current.sample) throw new Error(`covered ${cell.grain} ${cell.start} has no sample`);
  if (current.sample.kind !== metric.kind) throw new Error(`expected a ${metric.kind} sample, got ${current.sample.kind}`);

  const own = ownNotes(cell);
  const typical = pickTypical(history);
  const vsTypical = typical
    ? toJudgement(metric, compareSamples(current.sample, typical.sample), "typical", [...own, ...typicalNotes(typical, cell.grain)])
    : null;
  const vsPrevious = previous && judgeable(previous.cell) && previous.sample
    ? toJudgement(metric, compareSamples(current.sample, previous.sample),
      cell.grain === "week" ? "previous" : "sameDay", [...own, ...holidayNotes(previous.cell, true)])
    : null;

  let headline: Judgement = vsTypical ?? vsPrevious
    ?? { verdict: "tooEarly", reason: "noHistory", values: {}, against: null, direction: null, notes: own };
  if (headline.verdict === "tooEarly" && headline.reason !== "noHistory" && widen) {
    const wide = widen();
    if (wide?.ok) headline = toJudgement(metric, wide, "fourWeeks", own);
  }
  return { ...base, typical, headline, vsTypical, vsPrevious };
}

function pick(entries: readonly Entry[], start: ShopDate | undefined): Entry {
  const latest = [...entries].sort((a, b) => b.cell.start.localeCompare(a.cell.start))[0];
  const found = start ? entries.find(e => e.cell.start === start) : latest;
  if (!found) throw new Error(start ? `no period starting ${start}` : "no periods given");
  return found;
}

/**
 * Judge one week of one metric. `weeks` holds that metric's weekly entries
 * (any order); `at` is any date in the week to judge (default: the latest).
 * A median time cannot be added up across weeks, so pass its 4-week medians
 * in `fourWeeks` to let it widen; every other kind is added up here.
 */
export function judgeWeek(
  metric: Metric, weeks: readonly Entry[],
  options: { at?: ShopDate; fourWeeks?: { recent: Sample; before: Sample } } = {},
): PeriodJudgement {
  const current = pick(weeks, options.at && weekStart(options.at));
  const start = current.cell.start;
  const byStart = new Map(weeks.map(e => [e.cell.start, e]));
  const history = weeks.filter(e => e.cell.start < start);

  const widen = () => {
    const window = (from: number) => Array.from({ length: WIDE_WEEKS }, (_, i) => byStart.get(addDays(start, -7 * (from + i))));
    const recent = window(0), before = window(WIDE_WEEKS);
    // Every one of the 8 weeks must be fully covered: a gap never counts as zero.
    if (![...recent, ...before].every(e => e && judgeable(e.cell) && e.sample)) return null;
    if (options.fourWeeks) return compareSamples(options.fourWeeks.recent, options.fourWeeks.before);
    const a = combineSamples(recent.map(e => e!.sample!)), b = combineSamples(before.map(e => e!.sample!));
    return a && b ? compareSamples(a, b) : null;
  };
  return judgeCore(metric, current, byStart.get(addDays(start, -7)), history, widen);
}

/**
 * Judge one day against the typical SAME weekday (a Saturday against
 * Saturdays) and against the same day a week earlier. No widening for days.
 */
export function judgeDay(metric: Metric, days: readonly Entry[], options: { at?: ShopDate } = {}): PeriodJudgement {
  const current = pick(days, options.at);
  const start = current.cell.start;
  const day = weekday(start);
  const history = days.filter(e => e.cell.start < start && weekday(e.cell.start) === day);
  return judgeCore(metric, current, days.find(e => e.cell.start === addDays(start, -7)), history, null);
}
