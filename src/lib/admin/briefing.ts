import { fill, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import type { DashboardSummary } from "./dashboard";
import { stockWatch } from "./dashboard-operations";
import { forecastFigures, reorderHref } from "./forecast-display";
import type { Forecast, ForecastRow } from "./stock-forecast";
import { formatTsh } from "./format";
import { can, type Role } from "./permissions";
import { addDays, judgeDay, judgeWeek, shopDateOf, weekday, type Entry } from "./progress/index";

type Copy = Dictionary["adminOverview"]["briefing"];
type BriefingData = {
  now: Date;
  role: Role;
  locale: Locale;
  actions: DashboardSummary["now"] | null;
  queue: { count: number; oldest?: string } | null;
  stock: Pick<Forecast, "rows" | "today"> | null;
  history: readonly Entry[] | null;
};

export type BriefingLine = {
  sku?: string;
  topic: "alert" | "waiting" | "progress" | "stock" | "failed" | "deliveries" | "cash" | "quiet";
  text: string;
  href: string;
};

const number = (value: number) => value.toLocaleString("en-TZ");
const metric = { kind: "count", better: "higher" } as const;

export function briefingPeriod(now: Date) {
  const today = shopDateOf(now);
  const monday = weekday(today) === 0;
  return { monday, start: addDays(today, monday ? -7 : -1) };
}

function waitingText(count: number, now: Date, oldest: string | undefined, t: Copy) {
  const minutes = oldest ? Math.floor((now.getTime() - Date.parse(oldest)) / 60000) : 0;
  if (!(minutes >= 1)) return fill(count === 1 ? t.waitingOne : t.waitingMany, { count: number(count) });
  const [value, one, many] = minutes >= 1440 ? [Math.floor(minutes / 1440), t.day, t.days] as const
    : minutes >= 60 ? [Math.floor(minutes / 60), t.hour, t.hours] as const
    : [minutes, t.minute, t.minutes] as const;
  const age = fill(value === 1 ? one : many, { count: number(value) });
  return fill(count === 1 ? t.agedOne : t.agedMany, { count: number(count), age });
}

function dayName(start: string, locale: Locale) {
  return new Date(start).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB",
    { weekday: "long", timeZone: "UTC" });
}

function progressLine(history: readonly Entry[], now: Date, locale: Locale, t: Copy): BriefingLine | null {
  const { monday, start } = briefingPeriod(now);
  const result = monday ? judgeWeek(metric, history, { at: start }) : judgeDay(metric, history, { at: start });
  const { headline, shown } = result;
  if (result.state !== "covered" || headline.verdict === null || shown === null) return null;

  // A widened S1 verdict belongs to the whole window, never to last week alone.
  const wide = headline.against === "fourWeeks";
  const count = wide ? Number(headline.values.value) : shown;
  let comparison = "";
  if (headline.verdict === "tooEarly") comparison = t.early;
  if (headline.verdict === "better" || headline.verdict === "worse") {
    const up = headline.verdict === "better";
    const clause = headline.against === "typical"
      ? monday ? (up ? t.aboveWeek : t.belowWeek) : (up ? t.aboveDay : t.belowDay)
      : wide ? (up ? t.aboveFour : t.belowFour)
      : monday ? (up ? t.abovePrevious : t.belowPrevious) : (up ? t.aboveSameDay : t.belowSameDay);
    comparison = fill(clause, {
      base: number(Number(headline.values.typical ?? headline.values.previous)),
      weekday: dayName(start, locale),
    });
  }
  const text = fill(count === 0 ? t.none : count === 1 ? t.one : t.many, {
    period: wide ? t.fourWeeks : monday ? t.lastWeek : t.yesterday, count: number(count), comparison,
  });
  return { topic: "progress", text, href: monday ? "/admin/more/analytics/progress?week=" + start
    : `/admin/orders?by=completed&from=${start}&to=${start}` };
}

/** Use S7's dates verbatim. Never infer the supplier lead from rounded cover. */
export function stockLine(row: ForecastRow, today: string, role: Role, locale: Locale): BriefingLine {
  const t = getDictionary(locale).adminOverview.briefing;
  const { out, pace, runsOut, order, orderBy } = forecastFigures(row, today, locale);
  const reorder = !can(role, "products.editStock") || !order ? ""
    : order < today || out ? t.orderNow : order === today ? t.orderToday : fill(t.orderBy, { date: orderBy });
  const template = out ? t.out : row.runOut === today ? t.today : t.soon;
  return {
    topic: "stock", sku: row.sku, href: reorderHref(locale),
    text: fill(template, { name: row.name, pace, date: runsOut, reorder }),
  };
}

/** Only the selected sentences and links cross the server boundary. Null reads
 * keep the other facts usable, but must never produce an all-clear. */
export function buildBriefing({ now, locale, role, actions, queue, stock, history }: BriefingData) {
  const t = getDictionary(locale).adminOverview.briefing;
  const lines: BriefingLine[] = [];
  const waiting = actions && actions.new + actions.awaiting_confirmation;
  if (waiting && waiting > 0) lines.push({
    topic: "waiting", text: waitingText(waiting, now, queue?.oldest, t),
    href: "/admin/orders?stage=new,awaiting_confirmation",
  });

  const { monday, start } = briefingPeriod(now);
  const hasPeriod = history?.some(({ cell }) => cell.start === start && cell.grain === (monday ? "week" : "day"));
  if (history && hasPeriod) {
    const progress = progressLine(history, now, locale, t);
    if (progress) lines.push(progress);
  }
  const first = stock && stockWatch(stock.rows)[0];
  if (first) lines.push(stockLine(first, stock.today, role, locale));

  // The Right now count is useful even without a zone alert.
  if (actions && actions.failed > 0) lines.push({
    topic: "failed", text: fill(actions.failed === 1 ? t.failedOne : t.failedMany, { count: number(actions.failed) }),
    href: "/admin/orders?stage=delivery_failed",
  });
  // Unpaid, dispatched orders only. Payment method is known on collection.
  // Leave space for the highest visible alert after device dismissals.
  const due = can(role, "analytics.view") ? actions?.to_collect_today : undefined;
  const amount = due != null && due > 0 ? formatTsh(due) : null;
  const combine = amount && queue && queue.count > 0 && lines.length >= 3;
  if (queue && queue.count > 0) {
    const template = combine ? (queue.count === 1 ? t.dueOne : t.dueMany)
      : (queue.count === 1 ? t.deliveryOne : t.deliveryMany);
    lines.push({
      topic: "deliveries", text: fill(template, { count: number(queue.count), amount: amount ?? "" }),
      href: "/admin/orders?stage=confirmed,preparing,out_for_delivery",
    });
  }
  if (amount && !combine) lines.push({
    topic: "cash", text: fill(t.cash, { amount }),
    href: "/admin/orders?stage=out_for_delivery&payment=unpaid",
  });

  const incomplete = !actions || !queue || !stock || !hasPeriod;
  if (!incomplete && !lines.length) lines.push({ topic: "quiet", text: t.quiet, href: "/admin/orders" });
  return { lines: lines.slice(0, 5), incomplete };
}
