import { fill, getDictionary, type Locale } from "@/lib/i18n";
import { adminHref } from "./dashboard-range";
import type { ForecastRow } from "./stock-forecast";

export const reorderHref = (locale: Locale) => adminHref("/admin/more/analytics/reorder", locale);

export function displayDate(date: string, locale: Locale, today: string) {
  return new Intl.DateTimeFormat(locale + "-TZ", {
    day: "numeric", month: "short", timeZone: "UTC",
    year: date.slice(0, 4) !== today.slice(0, 4) ? "numeric" : undefined,
  }).format(new Date(date));
}

export const forecastNumber = (value: number) => value.toLocaleString("en-TZ", { maximumFractionDigits: 2 });
export const meterDays = (value: number | null) => value === null ? null : Number(value.toFixed(1));

// S7 owns the forecast, including the shop date and supplier lead time.
// Keep the deadline and run-out labels identical on both screens.
export function forecastFigures(r: ForecastRow, today: string, locale: Locale) {
  const t = getDictionary(locale).adminReorder;
  const out = r.available === 0;
  const order = r.suggested ? r.orderBy : null;
  const urgent = !!order && (order <= today || out);
  const runsOut = out ? (r.outDays ? fill(r.outDays === 1 ? t.outOne : t.outDays, { n: r.outDays }) : t.out)
    : r.runOut === today ? t.today : r.runOut ? displayDate(r.runOut, locale, today) : "—";
  return {
    out, runsOut, order, urgent,
    orderBy: !order ? "—" : order < today || out ? t.now : order === today ? t.today : displayDate(order, locale, today),
    pace: r.pace === null ? "—" : forecastNumber(r.pace),
    suggested: r.suggested ? "+" + forecastNumber(r.suggested) : "—",
    long: r.windowDays === 90 && r.pace !== null,
    days: meterDays(r.daysLeft),
  };
}
