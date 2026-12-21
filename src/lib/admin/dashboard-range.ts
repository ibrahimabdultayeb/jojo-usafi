import type { DashboardRange } from "./dashboard";

export const presets = ["today", "7d", "30d", "month", "last-month"] as const;
export type Preset = typeof presets[number];
export type OverviewParams = Record<string, string | string[] | undefined>;
export type OverviewRange = {
  preset: Preset | "custom";
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
  days: number;
  compare: boolean;
  invalid: boolean;
  query: DashboardRange;
};

const dayMs = 86_400_000;

// Calendar arithmetic is on date strings. No dependence on the host's time zone.
export function shopDate(instant: Date) {
  return new Date(instant.getTime() + 3 * 3_600_000).toISOString().slice(0, 10);
}

function shift(date: string, days: number) {
  return new Date(Date.parse(date) + days * dayMs).toISOString().split("T")[0];
}

function isDate(date: unknown): date is string {
  return typeof date === "string" && /^[1-9]\d{3}-\d\d-\d\d$/.test(date)
    && Number.isFinite(Date.parse(date)) && shift(date, 0) === date;
}

export function parseOverviewRange(params: OverviewParams, now = new Date()): OverviewRange {
  const today = shopDate(now);
  const month = today.slice(0, 7) + "-01";
  const { from, to, range } = params;
  let preset: OverviewRange["preset"] = presets.find(p => p === range) ?? "7d";
  let start = shift(today, -6);
  let end = today;
  let invalid = false;
  if (from !== undefined || to !== undefined) {
    if (isDate(from) && isDate(to) && from <= to && to < "9999-12-31") {
      preset = "custom";
      start = from;
      end = to;
    } else {
      invalid = true;
      preset = "7d";
    }
  } else if (preset === "last-month") {
    end = shift(month, -1);
    start = end.slice(0, 7) + "-01";
  } else if (preset === "month") start = month;
  else if (preset === "today") start = today;
  else if (preset === "30d") start = shift(today, -29);

  const days = (Date.parse(end) - Date.parse(start)) / dayMs + 1;
  return {
    preset, start, end, days, invalid, compare: params.compare !== "0",
    previousStart: shift(start, -days), previousEnd: shift(start, -1),
    query: { from: start + "T00:00:00+03:00", to: shift(end, 1) + "T00:00:00+03:00" },
  };
}

export function overviewHref(range: Pick<OverviewRange, "preset" | "start" | "end" | "compare">, locale: string) {
  const query: Record<string, string> = range.preset === "custom"
    ? { from: range.start, to: range.end } : { range: range.preset };
  if (!range.compare) query.compare = "0";
  return adminHref("/admin", locale, query);
}

// Admin routes carry the language in the query, outside the storefront's /sw tree.
export function adminHref(path: string, locale: string, query: Record<string, string> = {}) {
  const params = new URLSearchParams(query);
  if (locale === "sw") params.set("lang", locale);
  return params.size ? path + "?" + params : path;
}
