import { z } from "zod";
import type { ProgressRow } from "./progress";
import {
  addDays, combineSamples, daysBetween, median, midnight, pickTypical, RULES,
  shopDateOf, valueOf, weekday, weekStart, type Entry, type Sample,
} from "./progress/index";

// Percentages are stored in basis points. A target of 725 means 7.25%.
export const metrics = ["completedOrders", "timeToConfirm", "productSales", "newBuyers", "conversion", "firstTimeDelivery"] as const;
export type Metric = typeof metrics[number];
export type Period = "week" | "month";
export const isRate = (m: Metric) => m === "conversion" || m === "firstTimeDelivery";
export const startOf = (day: string, period: Period) => period === "week" ? weekStart(day) : day.slice(0, 7) + "-01";
export function nextStart(start: string, period: Period) {
  if (period === "week") return addDays(start, 7);
  const d = new Date(start);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export const goalSchema = z.strictObject({
  metric: z.enum(metrics), period: z.enum(["week", "month"]), startsOn: z.iso.date(),
  target: z.int().positive().max(2147483647),
}).refine(g => startOf(g.startsOn, g.period) === g.startsOn && (!isRate(g.metric) || g.target <= 10000));
export type Goal = z.infer<typeof goalSchema>;
const count = z.int().nonnegative();
const month = z.object({
  start: z.iso.date(), confirm: z.number().nonnegative().nullable(), confirmed: count, visits: count, converted: count,
}).refine(m => m.start.endsWith("-01") && (m.confirmed === 0) === (m.confirm === null) && m.converted <= m.visits);
export const reportSchema = z.strictObject({
  today: z.iso.date(), goals: z.array(goalSchema), months: z.array(month).max(4),
});
type Report = z.infer<typeof reportSchema>;
type Point = { date: string; value: number | null };

// Use only whole Monday–Sunday weeks entirely before the goal period.
// Incomplete weeks (including unknown values) never dilute a weekday.
export function weekdayPattern(points: Point[], before: string) {
  const samples = new Map(points.map(p => [p.date, p.value]));
  const weeks: number[][] = [];
  const first = points.at(0)?.date;
  if (!first) return null;
  for (let start = addDays(weekStart(before), -7); start >= first && weeks.length < 4; start = addDays(start, -7)) {
    const week = Array.from({ length: 7 }, (_, i) => samples.get(addDays(start, i)));
    if (week.every((n): n is number => n != null)) weeks.push(week);
  }
  if (weeks.length < 4) return null;
  const weights = weeks[0].map((_, i) => median(weeks.map(w => w[i])));
  return weights.some(Boolean) ? weights : null;
}

/** Progress through the actual calendar, including the elapsed part of today.
 * When observation starts late or has a hole, the full-period total is unknown. */
export function totalPace(goal: Goal, points: Point[], now: string) {
  const today = shopDateOf(now);
  const start = startOf(today, goal.period);
  const until = nextStart(start, goal.period);
  const weights = weekdayPattern(points, start);
  const samples = new Map(points.map(p => [p.date, p.value]));
  const days = daysBetween(start, addDays(until, -1));
  let actual = 0, elapsed = 0, total = 0, remaining = 0;
  for (const { start: date } of days) {
    const weight = weights?.[weekday(date)] ?? 1;
    total += weight;
    if (date > today) { remaining++; continue; }
    const n = samples.get(date);
    if (n == null) return null;
    actual += n;
    elapsed += weight * (date < today ? 1 : (Date.parse(now) - midnight(today)) / 86400000);
  }
  const expected = Math.round(goal.target * elapsed / total);
  const need = Math.max(0, goal.target - actual);
  return {
    actual, expected, remaining, perDay: Math.ceil(need / Math.max(remaining, 1)),
    fraction: Math.min(1, actual / goal.target), weighted: !!weights,
    status: !need ? "reached" : actual === expected ? "onPace" : actual > expected ? "ahead" : "behind",
  } as const;
}

function entry(r: ProgressRow, metric: Metric) {
  return metric === "productSales" ? r.money?.productSales : r[metric];
}
function observed(e?: Entry) {
  return e && (e.cell.state === "covered" || (e.cell.state === "partial" && e.cell.why === "inProgress"))
    ? e.sample : null;
}
function monthlySample(rows: ProgressRow[], start: string, metric: Metric, report: Report): Sample | null {
  const end = nextStart(start, "month");
  const days = rows.filter(r => r.start >= start && r.start < end);
  const last = end > report.today ? report.today : addDays(end, -1);
  if (days.length !== daysBetween(start, last).length) return null;
  const samples = days.map(r => observed(entry(r, metric)));
  if (!samples.every((s): s is Sample => s != null)) return null;
  const m = report.months.find(m => m.start === start);
  if (metric === "timeToConfirm") return m ? { kind: "medianTime", minutes: m.confirm, n: m.confirmed } : null;
  if (metric === "conversion") return m ? { kind: "rate", hits: m.converted, total: m.visits } : null;
  return combineSamples(samples);
}

export function suggest(metric: Metric, typical: number | null) {
  if (typical == null || typical <= 0) return null;
  const improved = Math.round(typical * (metric === "timeToConfirm" ? 0.9 : 1.1) * (isRate(metric) ? 10000 : 1));
  if (improved > 2147483647) return null;
  return Math.max(1, isRate(metric) ? Math.min(10000, improved) : improved);
}
export type Suggestions = Record<Metric, Record<Period, number | null>>;

function suggestions(weeks: ProgressRow[], days: ProgressRow[], report: Report) {
  const result = {} as Suggestions;
  for (const key of metrics) {
    const history = weeks.map(w => entry(w,key)).filter((e): e is Entry => !!e);
    const weekly = pickTypical(history)?.value ?? null;
    const months = report.months.filter(m => m.start < startOf(report.today, "month"))
      .map(m => monthlySample(days, m.start, key, report)).map(s => s && valueOf(s));
    const monthly = months.length === 3 && months.every((n): n is number => n != null) ? median(months) : null;
    result[key] = { week: suggest(key, weekly), month: suggest(key, monthly) };
  }
  return result;
}

// Rates and the confirmation ceiling apply throughout the period. Neither
// adds up day by day. Never average medians or sum distinct daily visits.
export function thresholdPace(goal: Goal, sample: Sample | null) {
  const time = goal.metric === "timeToConfirm";
  if (!sample || (sample.kind !== "medianTime" && sample.kind !== "rate")) return null;
  const value = valueOf(sample);
  if (value === null) return null;
  const actual = time ? value : value * 10000;
  const early = sample.kind === "rate" ? sample.total < RULES.rate.minTotal : sample.n < RULES.medianTime.minN;
  const threshold = time ? goal.target : goal.target / 10000;
  const better = time ? value < threshold : value > threshold;
  return {
    actual, expected: goal.target,
    fraction: time ? (actual <= goal.target ? 1 : goal.target / actual) : Math.min(1,actual / goal.target),
    status: early ? "early" : value === threshold ? "onPace" : better ? "ahead" : "behind",
  } as const;
}

export function goalModel(report: Report, weeks: ProgressRow[], days: ProgressRow[], editor: boolean) {
  const { today, goals } = report;
  const now = days.at(-1)?.settings.now ?? weeks.at(-1)!.settings.now;
  if (shopDateOf(now) !== today || weeks.at(-1)?.start !== weekStart(today)) throw new Error("Stale goal data");
  const rows = goals.map(goal => {
    const { metric, period } = goal;
    const start = startOf(today, period);
    const scheduled = goal.startsOn > today;
    if (scheduled) return { goal, start: goal.startsOn, scheduled, pace: null };
    const pace = isRate(metric) || metric === "timeToConfirm"
      ? thresholdPace(goal, period === "week" ? observed(entry(weeks.at(-1)!, metric))
        : monthlySample(days, start, metric, report))
      : totalPace(goal, days.map(d => {
          const s = observed(entry(d,metric));
          return { date: d.start, value: s && valueOf(s) };
        }), now);
    return { goal, start, scheduled, pace };
  }).sort((a,b) => Number(a.scheduled) - Number(b.scheduled)
    || metrics.indexOf(a.goal.metric) - metrics.indexOf(b.goal.metric)
    || a.goal.period.localeCompare(b.goal.period) || a.start.localeCompare(b.start));
  return { today, rows, suggestions: editor ? suggestions(weeks, days, report) : null };
}
export type GoalSummary = ReturnType<typeof goalModel>;
