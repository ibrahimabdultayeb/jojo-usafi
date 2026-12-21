import "server-only";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import {
  addDays, coverageCell, isPossibleGapDay, pickTypical, shopDateOf, toInstant, weekday, weekStart,
  type CoverageCell, type Entry, type Grain, type Period, type ProgressSettings, type Sample,
} from "./progress/index";

const count = z.number().int().nonnegative();
const duration = z.number().nonnegative().nullable();
const instant = z.iso.datetime({ offset: true });
const date = z.iso.date();
const settings = z.object({
  now: instant, tradingSince: date.nullable(), trackingSince: instant.nullable(),
  webCountsFrom: date.nullable(), retainedFrom: instant,
  exclusions: z.array(z.object({ startsAt: instant, endsAt: instant })
    .refine(x => Date.parse(x.startsAt) < Date.parse(x.endsAt))),
});
const time = z.object({ minutes: duration, n: count }).refine(x => (x.minutes === null) === (x.n === 0));
const row = z.object({
  start: date, end: date, settings, hasDemoOrders: z.boolean(),
  webCoverage: z.enum(["untracked", "expired", "partial", "covered"]),
  tradingCoverage: z.enum(["notTrading", "partial", "covered"]),
  web: z.object({
    visits: count, converted: count, viewers: count, adds: count,
    checkouts: count, finished: count, searches: count, misses: count,
    days: z.array(z.object({ day: date, visits: count, storefrontOrders: count })),
  }).refine(w => w.converted <= w.visits && w.viewers <= w.visits && w.adds <= w.viewers
    && w.checkouts <= w.visits && w.finished <= w.checkouts && w.misses <= w.searches).nullable(),
  trading: z.object({
    placed: count, cancelled: count, completed: count, newBuyers: count,
    confirmed: count, confirmMinutes: duration, timed: count, deliveryMinutes: duration,
    dispatched: count, firstTime: count, issues: count, stockOutDays: count,
    fourWeeks: z.object({ confirm: time, delivery: time }).nullable(),
  }).refine(t => t.cancelled <= t.placed && t.newBuyers <= t.completed && t.timed <= t.completed
    && t.firstTime <= t.dispatched && (t.confirmed === 0) === (t.confirmMinutes === null)
    && (t.timed === 0) === (t.deliveryMinutes === null)).nullable(),
  money: z.object({
    productSales: count, revenue: count, payments: count, averageOrder: count.nullable(),
    costCoverage: z.number().min(0).max(1).nullable(), grossProfit: z.number().int().nullable(),
  }).refine(m => (m.grossProfit !== null) === ((m.costCoverage ?? 0) >= 0.8)).nullable().optional(),
});
type Raw = z.infer<typeof row>;

// S2 starts observation at the later of actual tracking and the Lead's clean
// date. A missing clean date must not expose earlier staff or test activity.
function webCell(period: Period, s: ProgressSettings): CoverageCell {
  const clean = s.webCountsFrom;
  const trackingSince = !clean || !s.trackingSince ? null
    : toInstant(s.trackingSince) > toInstant(clean) ? s.trackingSince : clean;
  return coverageCell(period, "web", { ...s, trackingSince, webCountsFrom: period.start });
}

function asEntries(raw: Raw, grain: Grain, history: Entry[]) {
  const { start, end, settings: s, hasDemoOrders, web: w, trading: t, money: m } = raw;
  const period = { grain, start, end };
  const trading = coverageCell(period, "trading", s);
  const web = webCell(period, s);
  if (web.state !== raw.webCoverage || trading.state !== raw.tradingCoverage
    || (t === null) !== (trading.state === "notTrading")
    || (w === null) !== (web.state === "untracked" || web.state === "expired")
    || (m !== undefined && (m === null) !== (t === null))
    || (t && m && (m.averageOrder === null) !== (t.completed === 0))) {
    throw new Error("Inconsistent progress coverage");
  }

  // Use S1's holiday and same-weekday rules, and never let a flagged day
  // become the baseline for a later day. Evidence is already oldest first.
  const possibleGapDays: string[] = [];
  let lastDay = "";
  for (const d of w?.days ?? []) {
    if (d.day < start || d.day >= end || d.day <= lastDay) throw new Error("Invalid progress day");
    lastDay = d.day;
    const day = { grain: "day" as const, start: d.day, end: addDays(d.day, 1) };
    const cell = webCell(day, s);
    if (cell.state !== "covered") continue;
    const typical = d.visits === 0 && pickTypical(history.filter(e => weekday(e.cell.start) === weekday(d.day)));
    if (isPossibleGapDay({ ...d, typicalVisits: typical ? typical.value : null })) {
      possibleGapDays.push(d.day);
    } else {
      history.push({ cell, sample: { kind: "count", value: d.visits } });
    }
  }
  const observed = possibleGapDays.length ? webCell(period, { ...s, possibleGapDays }) : web;
  const entry = (cell: CoverageCell, sample: Sample | null): Entry => ({ cell, sample });
  const number = (value: number): Sample => ({ kind: "count", value });
  const rate = (hits: number, total: number): Sample => ({ kind: "rate", hits, total });
  const median = (minutes: number | null, n: number): Sample => ({ kind: "medianTime", minutes, n });
  const amount = (tzs: number, n: number): Sample => ({ kind: "moneyTotal", tzs, n });
  return {
    ...period, settings: { ...s, possibleGapDays }, hasDemoOrders,
    coverage: { web: observed, trading },
    visits: entry(observed, w && number(w.visits)),
    conversion: entry(observed, w && rate(w.converted, w.visits)),
    addToCart: entry(observed, w && rate(w.adds, w.viewers)),
    checkoutCompletion: entry(observed, w && rate(w.finished, w.checkouts)),
    searchMisses: entry(observed, w && rate(w.misses, w.searches)),
    ordersPlaced: entry(trading, t && number(t.placed - t.cancelled)),
    completedOrders: entry(trading, t && number(t.completed)),
    cancellationRate: entry(trading, t && rate(t.cancelled, t.placed)),
    newBuyers: entry(trading, t && number(t.newBuyers)),
    returningShare: entry(trading, t && rate(t.completed - t.newBuyers, t.completed)),
    timeToConfirm: entry(trading, t && median(t.confirmMinutes, t.confirmed)),
    timeToDeliver: entry(trading, t && median(t.deliveryMinutes, t.timed)),
    firstTimeDelivery: entry(trading, t && rate(t.firstTime, t.dispatched)),
    issueRate: entry(trading, t && rate(t.issues, t.completed)),
    stockOutDays: entry(trading, t && number(t.stockOutDays)),
    fourWeeks: t?.fourWeeks ? {
      timeToConfirm: median(t.fourWeeks.confirm.minutes, t.fourWeeks.confirm.n),
      timeToDeliver: median(t.fourWeeks.delivery.minutes, t.fourWeeks.delivery.n),
    } : null,
    // Absence is a permission boundary. Missing costs must never become zero profit.
    ...(m === undefined ? {} : { money: {
      productSales: entry(trading, m && t && amount(m.productSales, t.completed)),
      revenue: entry(trading, m && amount(m.revenue, m.payments)),
      averageOrder: entry(trading, m && t && { kind: "averageMoney", tzs: m.averageOrder, n: t.completed }),
      costCoverage: m?.costCoverage ?? null,
      grossProfit: m?.grossProfit != null && t ? entry(trading, amount(m.grossProfit, t.completed)) : null,
    } }),
  };
}

export type ProgressRow = ReturnType<typeof asEntries>;

// Ordered, contiguous periods including the current one. A missing row, denied
// request or bad contract is unavailable, never an empty history.
async function readProgress(grain: Grain, size: number): Promise<ProgressRow[] | null> {
  if (!Number.isInteger(size) || size < 1 || size > (grain === "week" ? 104 : 730)) return null;
  try {
    const db = await getServerSupabase();
    const response = grain === "week"
      ? await db.rpc("jojo_progress_weeks", { p_weeks: size })
      : await db.rpc("jojo_progress_days", { p_days: size });
    if (response.error) return null;
    const rows = z.array(row).length(size).parse(response.data);
    const first = rows[0];
    const today = shopDateOf(first.settings.now);
    const anchor = grain === "week" ? weekStart(today) : today;
    const step = grain === "week" ? 7 : 1;
    const history: Entry[] = [];
    return rows.map((r, i) => {
      if (r.start !== addDays(anchor, step * (i + 1 - size)) || r.end !== addDays(r.start, step)
        || r.settings.now !== first.settings.now || r.settings.tradingSince !== first.settings.tradingSince
        || r.settings.webCountsFrom !== first.settings.webCountsFrom || r.settings.trackingSince !== first.settings.trackingSince
        || r.settings.retainedFrom !== first.settings.retainedFrom || r.hasDemoOrders !== first.hasDemoOrders
        || (r.money === undefined) !== (first.money === undefined)) throw new Error("Invalid progress history");
      return asEntries(r, grain, history);
    });
  } catch {
    return null;
  }
}

export const getProgressWeeks = (weeks = 13) => readProgress("week", weeks);
export const getProgressDays = (days = 35) => readProgress("day", days);
