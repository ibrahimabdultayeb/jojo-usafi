import { fill, getDictionary, type Locale } from "@/lib/i18n";
import type { ProgressRow } from "@/lib/admin/progress";
import { addDays, holidaysIn, judgeWeek, shopDateOf, weekday, type PeriodJudgement } from "@/lib/admin/progress/index";
import { rate } from "@/lib/admin/journey";

const metrics = ["completedOrders", "visits", "conversion"] as const;
type Headline = typeof metrics[number];
type Week = Pick<ProgressRow, Headline | "start" | "end" | "settings" | "hasDemoOrders">;

function explain(result: PeriodJudgement, metric: Headline, week: Week, locale: Locale) {
  const { adminOverview: { weekly: t }, adminProgress: { reasons } } = getDictionary(locale);
  const { reason, values, verdict, against } = result.headline;
  const format = (n: number) => metric === "conversion" ? rate(n) : n.toLocaleString("en-TZ");
  const fields = { ...values };
  for (const name of ["value", "typical", "previous"]) {
    const n = values[name];
    if (typeof n === "number") fields[name] = format(n);
  }
  if (values.date) fields.date = new Date(String(values.date)).toLocaleDateString(
    locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  if (verdict && verdict !== "tooEarly") {
    if (against === "typical" && result.typical) return fill(t.typical, { ...fields, count: result.typical.count });
    if (against === "previous") return fill(t.previous, fields);
    if (against === "fourWeeks") return fill(t.fourWeeks, fields);
  }
  switch (reason) {
    case "notTrading": return fill(t.notTrading, fields);
    case "notTradingYet": return t.notTradingYet;
    case "notTracked": return fill(t.untrackedFrom, fields);
    case "notTrackedYet": return week.settings.trackingSince ? t.clean : t.noTracking;
    case "tooFewCount": return fill(metric === "visits" ? t.smallVisits : t.smallOrders, fields);
    case "tooFewBase": return fill(t.smallBase, fields);
    case "tooFewEvents": return t.smallEvents;
    case "inProgress": return t.inProgress;
    default: return fill(reasons[reason], fields);
  }
}

// S2 returns contiguous weeks, oldest first, ending with the open shop week.
// Select the week independently of the date range on the rest of the Overview.
export function weeklySnapshot(weeks: readonly Week[], locale: Locale) {
  const latest = weeks.at(-1);
  if (!latest) return null;
  const today = shopDateOf(latest.settings.now);
  const monday = weekday(today) === 0;
  const week = monday ? weeks.at(-2) : latest;
  if (!week) return null;
  const rows = metrics.map(key => {
    const result = judgeWeek({ kind: key === "conversion" ? "rate" : "count", better: "higher" },
      weeks.map(w => w[key]), { at: week.start });
    const { headline, state, shown } = result;
    // An unfinished week has a value so far, but cannot get a directional verdict.
    const status = headline.verdict ?? (headline.reason === "inProgress" ? "tooEarly" : state);
    const value = shown === null ? null : key === "conversion" ? rate(shown) : shown.toLocaleString("en-TZ");
    return { key, status, value, explanation: explain(result, key, week, locale) };
  });
  return { monday, start: week.start, end: monday ? addDays(week.end, -1) : today,
    holiday: holidaysIn(week.start, week.end).length > 0, demo: week.hasDemoOrders, rows };
}
