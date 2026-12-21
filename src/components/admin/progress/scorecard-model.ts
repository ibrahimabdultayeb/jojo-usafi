/**
 * The Progress page's weekly scorecard, as plain data (analytics plan F1, W1/W2, slice S3).
 *
 * Pure: no React, no database. S2's reader supplies the weeks, S1 judges each
 * measure, and this decides what the page may show:
 * - verdicts read "Too early" before the first verdict day (plan Part 1);
 * - website weeks recorded before clean counting are greyed "before clean
 *   counting" (S2 withholds their numbers), while weeks before any tracking stay
 *   "not tracked": neither ever shows as zero;
 * - money rows exist only for roles that may see money AND only when the
 *   database returned them. Order staff never receive a money row.
 */
import type { ProgressRow } from "@/lib/admin/progress";
import {
  coverageReason, isShopDate, judgeWeek, shopDateOf, showsNumber, toInstant, valueOf, weekStart,
  holidaysIn, type CoverageCell, type CoverageState, type Entry, type Judgement, type Metric,
  type Note, type ReasonKey, type Sample, type ShopDate, type Values, type Verdict,
} from "@/lib/admin/progress/index";
import { can, type Role } from "@/lib/admin/permissions";

export const PROGRESS_PATH = "/admin/more/analytics/progress";

/** Plan Part 1: the first week-against-week verdicts arrive on Monday 11 January 2027. */
export const FIRST_VERDICT_DAY: ShopDate = "2027-01-11";

export type Unit = "count" | "percent" | "per100" | "minutes" | "tzs";
export type Group = "sales" | "orders" | "website" | "customers" | "service" | "stock";
export const GROUPS: readonly Group[] = ["sales", "orders", "website", "customers", "service", "stock"];

/**
 * What a measure's sample counts, when it is not simply "orders": a rate's
 * denominator, or revenue's payments. A "too few" reason then names it
 * ("No deliveries yet") instead of a bare number ("This rate rests on only 0").
 */
export const SAMPLE_NOUNS = [
  "orders", "completedOrders", "visits", "productVisits", "checkouts", "searches", "deliveries", "payments",
] as const;
export type SampleNoun = typeof SAMPLE_NOUNS[number];

type Money = NonNullable<ProgressRow["money"]>;
type Spec = Metric & {
  id: string; group: Group; unit: Unit; money?: true; noun?: SampleNoun;
  /** undefined: not available to this caller. null: no value this week (gross profit only). */
  entry: (row: ProgressRow) => Entry | null | undefined;
  /** S2's median over the 4 weeks ending with this row, for widening median times. */
  four?: (row: ProgressRow) => Sample | null;
};

const money = (pick: (m: Money) => Entry | null) => (row: ProgressRow) => row.money ? pick(row.money) : undefined;

export const SPECS = [
  { id: "productSales", group: "sales", kind: "moneyTotal", better: "higher", unit: "tzs", money: true, entry: money(m => m.productSales) },
  { id: "revenue", group: "sales", kind: "moneyTotal", better: "higher", unit: "tzs", money: true, noun: "payments", entry: money(m => m.revenue) },
  { id: "averageOrder", group: "sales", kind: "averageMoney", better: "higher", unit: "tzs", money: true, entry: money(m => m.averageOrder) },
  { id: "grossProfit", group: "sales", kind: "moneyTotal", better: "higher", unit: "tzs", money: true, entry: money(m => m.grossProfit) },
  { id: "ordersPlaced", group: "orders", kind: "count", better: "higher", unit: "count", entry: r => r.ordersPlaced },
  { id: "completedOrders", group: "orders", kind: "count", better: "higher", unit: "count", entry: r => r.completedOrders },
  { id: "cancellationRate", group: "orders", kind: "rate", better: "lower", unit: "percent", noun: "orders", entry: r => r.cancellationRate },
  { id: "visits", group: "website", kind: "count", better: "higher", unit: "count", entry: r => r.visits },
  { id: "conversion", group: "website", kind: "rate", better: "higher", unit: "percent", noun: "visits", entry: r => r.conversion },
  { id: "addToCart", group: "website", kind: "rate", better: "higher", unit: "percent", noun: "productVisits", entry: r => r.addToCart },
  { id: "checkoutCompletion", group: "website", kind: "rate", better: "higher", unit: "percent", noun: "checkouts", entry: r => r.checkoutCompletion },
  { id: "searchMisses", group: "website", kind: "rate", better: "lower", unit: "percent", noun: "searches", entry: r => r.searchMisses },
  { id: "newBuyers", group: "customers", kind: "count", better: "higher", unit: "count", entry: r => r.newBuyers },
  { id: "returningShare", group: "customers", kind: "rate", better: "higher", unit: "percent", noun: "completedOrders", entry: r => r.returningShare },
  { id: "timeToConfirm", group: "service", kind: "medianTime", better: "lower", unit: "minutes", entry: r => r.timeToConfirm,
    four: r => r.fourWeeks?.timeToConfirm ?? null },
  { id: "timeToDeliver", group: "service", kind: "medianTime", better: "lower", unit: "minutes", entry: r => r.timeToDeliver,
    four: r => r.fourWeeks?.timeToDeliver ?? null },
  { id: "firstTimeDelivery", group: "service", kind: "rate", better: "higher", unit: "percent", noun: "deliveries", entry: r => r.firstTimeDelivery },
  { id: "issueRate", group: "service", kind: "rate", better: "lower", unit: "per100", noun: "completedOrders", entry: r => r.issueRate },
  { id: "stockOutDays", group: "stock", kind: "count", better: "lower", unit: "count", entry: r => r.stockOutDays },
] as const satisfies readonly Spec[];

export type MetricId = typeof SPECS[number]["id"];

/** W2: the six rows a phone shows first. Order staff see orders placed instead of product sales. */
export function headlineIds(finance: boolean): MetricId[] {
  return ["completedOrders", finance ? "productSales" : "ordersPlaced", "visits", "conversion", "timeToConfirm", "firstTimeDelivery"];
}

/** "fewSample" carries `noun` and `count` in its values; the screen picks the none/one/many sentence. */
export type ReasonRef = { key: ReasonKey | "firstVerdicts" | "noProfit" | "fewSample"; values: Values };
export type Comparison = {
  verdict: Verdict | null;
  reason: ReasonRef;
  direction: "up" | "down" | "flat" | null;
  notes: Note[];
  /** True when a real verdict is held back until the first verdict day. */
  held: boolean;
};
export type Point = { start: ShopDate; value: number | null; state: CoverageState; unknown?: true };
export type ScoreRow = {
  id: MetricId; group: Group; unit: Unit; better: Metric["better"]; top: boolean;
  state: CoverageState;
  /** null = no number for this week; the screen names the state instead. Never zero. */
  value: number | null;
  previous: { value: number | null; state: CoverageState } | null;
  typical: { value: number; count: number } | null;
  verdict: Comparison;
  vsTypical: Comparison | null;
  vsPrevious: Comparison | null;
  trend: Point[];
};
export type WeekCell = {
  start: ShopDate; end: ShopDate; web: CoverageState; trading: CoverageState; holiday: boolean; current: boolean;
};
export type Scorecard = {
  today: ShopDate;
  weeks: WeekCell[];
  selected: ShopDate;
  previousWeek: ShopDate | null;
  nextWeek: ShopDate | null;
  rows: ScoreRow[];
  /** Set while verdicts are held back (before the first verdict day). */
  verdictsFrom: ShopDate | null;
  /** Fully counted weeks in the loaded history, per family (for the "typical" meter). */
  history: { trading: number; web: number };
  anyCounted: boolean;
  hasDemoOrders: boolean;
  finance: boolean;
};

type Settings = ProgressRow["settings"];

/**
 * The state to draw. S2 reports website weeks before clean counting as "not
 * tracked" and withholds their numbers. When tracking was in fact running,
 * the honest label is "before clean counting" (greyed), not "not tracked".
 */
export function displayState(cell: CoverageCell, s: Settings): CoverageState {
  if (cell.family !== "web" || cell.state !== "untracked" || (cell.why !== "beforeTracking" && cell.why !== "noTracking")) {
    return cell.state;
  }
  if (!s.trackingSince || toInstant(s.trackingSince) >= toInstant(cell.end)) return cell.state;
  const clean = s.webCountsFrom ? toInstant(s.webCountsFrom) : null;
  return clean === null || clean > toInstant(cell.start) ? "beforeClean" : cell.state;
}

/** S1's "too few" reasons about a period's sample size (not about the count itself). */
const SAMPLE_SHORT: ReadonlySet<ReasonKey> = new Set([
  "tooFewBase", "tooFewBaseNone", "tooFewOrdersNone", "tooFewOrdersOne", "tooFewOrdersMany",
]);

/** Name what the sample counts when the measure says so; otherwise keep S1's own sentence. */
export function sampleReason(key: ReasonKey, values: Values, noun?: SampleNoun): ReasonRef {
  return noun && SAMPLE_SHORT.has(key) ? { key: "fewSample", values: { ...values, count: values.count ?? 0, noun } } : { key, values };
}

/** An S1 judgement as the page shows it, held as "Too early" before the first verdict day. */
export function comparison(j: Judgement, hold: boolean, noun?: SampleNoun): Comparison {
  const held = hold && (j.verdict === "better" || j.verdict === "same" || j.verdict === "worse");
  return held
    ? { verdict: "tooEarly", reason: { key: "firstVerdicts", values: { date: FIRST_VERDICT_DAY } }, direction: null, notes: j.notes, held }
    : { verdict: j.verdict, reason: sampleReason(j.reason, j.values, noun), direction: j.direction, notes: j.notes, held };
}

function noVerdict(reason: ReasonRef, notes: Note[] = []): Comparison {
  return { verdict: null, reason, direction: null, notes, held: false };
}

function point(spec: Spec, row: ProgressRow): Point {
  const entry = spec.entry(row);
  const cell = spec.group === "website" ? row.coverage.web : row.coverage.trading;
  const state = displayState(cell, row.settings);
  if (!entry) return { start: row.start, value: null, state, ...(entry === null && showsNumber(state) ? { unknown: true as const } : {}) };
  const value = entry.sample && showsNumber(state) ? valueOf(entry.sample) : null;
  return { start: row.start, value, state };
}

function scoreRow(spec: Spec, rows: ProgressRow[], index: number, hold: boolean, top: boolean): ScoreRow | null {
  const row = rows[index];
  const entry = spec.entry(row);
  if (entry === undefined) return null;
  const trend = rows.map(r => point(spec, r));
  const here = trend[index];
  const before = index > 0 ? trend[index - 1] : null;
  const base = {
    id: spec.id as MetricId, group: spec.group, unit: spec.unit, better: spec.better, top, trend,
    state: here.state, value: here.value,
    previous: before && { value: before.value, state: before.state },
  };

  // Gross profit is withheld while cost prices cover under 80% of sales: a missing cost is never a zero cost.
  if (entry === null) {
    const cell = row.coverage.trading;
    const coverage = coverageReason(cell);
    const reason: ReasonRef = coverage && cell.state !== "partial"
      ? { key: coverage.reason, values: coverage.values } : { key: "noProfit", values: {} };
    return { ...base, typical: null, verdict: noVerdict(reason), vsTypical: null, vsPrevious: null };
  }

  const entries = rows.map(r => spec.entry(r)).filter((e): e is Entry => !!e);
  const recent = spec.four?.(row) ?? null;
  const earlier = index >= 4 ? spec.four?.(rows[index - 4]) ?? null : null;
  const j = judgeWeek(spec, entries, { at: row.start, ...(recent && earlier ? { fourWeeks: { recent, before: earlier } } : {}) });

  if (here.state === "beforeClean") {
    return { ...base, typical: null, verdict: noVerdict({ key: "beforeClean", values: {} }, j.headline.notes), vsTypical: null, vsPrevious: null };
  }
  // S2 starts website weeks at clean counting, so its cell cannot say when
  // tracking really began. Name the real first day.
  const cell = row.coverage.web;
  if (spec.group === "website" && here.state === "untracked" && row.settings.trackingSince
    && (cell.why === "beforeTracking" || cell.why === "noTracking")) {
    const reason: ReasonRef = { key: "notTracked", values: { date: shopDateOf(row.settings.trackingSince) } };
    return { ...base, typical: null, verdict: noVerdict(reason, j.headline.notes), vsTypical: null, vsPrevious: null };
  }
  return {
    ...base,
    typical: j.typical && { value: j.typical.value, count: j.typical.count },
    verdict: comparison(j.headline, hold, spec.noun),
    vsTypical: j.vsTypical && comparison(j.vsTypical, hold, spec.noun),
    vsPrevious: j.vsPrevious && comparison(j.vsPrevious, hold, spec.noun),
  };
}

/**
 * Build the scorecard for one week. `week` may be any date in it; an unknown
 * or missing week falls back to the last FINISHED week (plan F1: every Monday
 * you see last week). Rows must be S2's contiguous, oldest-first weeks.
 */
export function buildScorecard(rows: ProgressRow[], role: Role, week?: string): Scorecard {
  if (!rows.length) throw new Error("no progress weeks");
  const s = rows[0].settings;
  const today = shopDateOf(s.now);
  const wanted = week && isShopDate(week) ? weekStart(week) : null;
  const found = wanted ? rows.findIndex(r => r.start === wanted) : -1;
  const index = found >= 0 ? found : Math.max(0, rows.length - (rows[rows.length - 1].end > today ? 2 : 1));
  const finance = can(role, "analytics.view") && rows.every(r => r.money !== undefined);
  const hold = today < FIRST_VERDICT_DAY;
  const top = new Set(headlineIds(finance));

  const specs = (SPECS as readonly Spec[]).filter(spec => !spec.money || finance);
  const scored = specs.map(spec => scoreRow(spec, rows, index, hold, top.has(spec.id as MetricId)))
    .filter((r): r is ScoreRow => r !== null);

  const weeks = rows.map(r => ({
    start: r.start, end: r.end,
    web: displayState(r.coverage.web, r.settings), trading: displayState(r.coverage.trading, r.settings),
    holiday: holidaysIn(r.start, r.end).length > 0, current: r.start <= today && today < r.end,
  }));
  const counted = (family: "web" | "trading") => weeks.filter(w => w[family] === "covered").length;
  return {
    today, weeks, selected: rows[index].start,
    previousWeek: index > 0 ? rows[index - 1].start : null,
    nextWeek: index < rows.length - 1 ? rows[index + 1].start : null,
    rows: scored, verdictsFrom: hold ? FIRST_VERDICT_DAY : null,
    history: { trading: counted("trading"), web: counted("web") },
    anyCounted: weeks.some(w => w.web === "covered" || w.trading === "covered"),
    hasDemoOrders: rows[0].hasDemoOrders, finance,
  };
}
