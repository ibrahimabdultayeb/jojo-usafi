import { fill, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";
import type { DashboardSeller, DashboardSummary } from "./dashboard";
import { formatTsh } from "./format";
import { can, type Role } from "./permissions";
import { addDays, judgeDay, judgeWeek, shopDateOf, weekday, type Entry } from "./progress/index";

type Copy = Dictionary["adminOverview"]["briefing"];
type Stock = Pick<DashboardSeller, "name" | "sku" | "available" | "days_of_cover" | "units">;
type BriefingData = {
  now: Date;
  role: Role;
  locale: Locale;
  actions: DashboardSummary["now"] | null;
  queue: { count: number; oldest?: string } | null;
  stock: readonly Stock[] | null;
  history: readonly Entry[] | null;
};

export type BriefingLine = {
  topic: "waiting" | "progress" | "stock" | "failed" | "deliveries" | "cash" | "quiet";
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

function stockLine(item: Stock, role: Role, t: Copy, now: Date, locale: Locale): BriefingLine {
  const { name, sku, available, days_of_cover: days } = item;
  const template = available <= 0 ? t.out : days == null || item.units < 5 ? t.low
    : days < 1 ? t.today : Math.round(days) === 1 ? t.tomorrow : t.soon;
  // D8's three-day default until supplier lead times are available. Whole
  // days only for the deadline, so rounding cover up cannot defer an order.
  const manage = can(role, "products.editStock");
  const leadDays = 3;
  const reorder = !manage || days == null ? "" : days < leadDays + 1 ? t.orderNow
    : fill(t.orderBy, { weekday: dayName(addDays(shopDateOf(now), Math.floor(days) - leadDays), locale) });
  return {
    topic: "stock",
    text: fill(template, { name, reorder, count: days == null ? "" : Math.round(days) }),
    href: manage ? "/admin/products/" + encodeURIComponent(sku) : "#overview-stock",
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
  if (stock?.length) lines.push(stockLine(stock[0], role, t, now, locale));

  // Existing Right now count, independent of the future alerts service.
  if (actions && actions.failed > 0) lines.push({
    topic: "failed", text: fill(actions.failed === 1 ? t.failedOne : t.failedMany, { count: number(actions.failed) }),
    href: "/admin/orders?stage=delivery_failed",
  });
  // Unpaid, dispatched orders only. Payment method is known on collection.
  // When four topics already take priority, keep the amount in the delivery
  // sentence instead of dropping it or adding a sixth line.
  const due = can(role, "analytics.view") ? actions?.to_collect_today : undefined;
  const amount = due != null && due > 0 ? formatTsh(due) : null;
  const combine = amount && queue && queue.count > 0 && lines.length === 4;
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
