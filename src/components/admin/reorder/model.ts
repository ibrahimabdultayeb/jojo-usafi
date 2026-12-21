import type { ForecastRow } from "@/lib/admin/stock-forecast";

export const pageSize = 12;

/** Put actionable orders first. An unknown pace never produces a deadline. */
export function reorderRows(rows: ForecastRow[], query = "") {
  const search = query.toLowerCase().trim();
  const rank = (r: ForecastRow) => r.suggested ? 0 : r.available === 0 ? 1 : r.pace ? 2 : 3;
  return rows.filter(r => r.lifecycle === "active" && (r.name + " " + r.sku).toLowerCase().includes(search))
    .sort((a, b) => rank(a) - rank(b)
      || (a.orderBy ?? "").localeCompare(b.orderBy ?? "")
      || (b.views ?? 0) - (a.views ?? 0)
      || a.sku.localeCompare(b.sku));
}

export function displayDate(date: string, locale: "en" | "sw", today: string) {
  return new Intl.DateTimeFormat(locale + "-TZ", {
    day: "numeric", month: "short", timeZone: "UTC",
    year: date.slice(0, 4) !== today.slice(0, 4) ? "numeric" : undefined,
  }).format(new Date(date));
}
