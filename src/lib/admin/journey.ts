import type { AnalyticsFilters, AnalyticsReports } from "./analytics";
import { overviewHref, type OverviewParams, type OverviewRange } from "./dashboard-range";
import { can, type Role } from "./permissions";

export const sources = ["direct", "search", "social", "referral", "campaign"] as const;
export const devices = ["mobile", "tablet", "desktop"] as const;
export const journeyPath = "/admin/more/analytics/website-journey";
export type Traffic = AnalyticsReports["jojo_analytics_overview"];
export type Coverage = Pick<Traffic, "tracking_since" | "retained_from" | "refreshed_at">;

export function parseFilters(params: OverviewParams): AnalyticsFilters {
  const slug = (v: unknown) => typeof v === "string" && /^[a-z0-9-]{1,100}$/.test(v) ? v : undefined;
  return {
    source: sources.find(s => s === params.source), device: devices.find(d => d === params.device),
    zone: slug(params.zone), category: slug(params.category),
  };
}
export function journeyHref(range: OverviewRange, locale: string, filters: AnalyticsFilters = {}) {
  const params = new URLSearchParams(overviewHref(range, locale).split("?")[1]);
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  return journeyPath + "?" + params;
}

export function rate(value: number | null) {
  return value == null ? "—" : (100 * value).toLocaleString("en-TZ", { maximumFractionDigits: 1 }) + "%";
}
export function drop(lost: number, reached: number) {
  return rate(reached ? lost / reached : null);
}

// Use intervals even on multi-year selections. Never infer daily sessions
// from a period aggregate or allocate a node for every day.
export function coverage(meta: Coverage, from: string, to: string) {
  const start = Date.parse(from), end = Date.parse(to);
  const first = meta.tracking_since ? Date.parse(meta.tracking_since) : Infinity;
  const retained = Date.parse(meta.retained_from);
  const last = Date.parse(meta.refreshed_at);
  const available = Math.max(first, retained);
  const state = first >= end || start >= last ? "untracked"
    : retained >= end ? "expired" : available > start ? "partial" : "covered";
  const before = Math.min(end, Math.max(start, available));
  const until = Math.max(before, Math.min(end, last));
  return {
    state: state as "partial" | "expired" | "covered" | "untracked", observed: state === "covered" || state === "partial",
    since: available === Infinity ? null : new Date(available),
    spans: [before - start, until - before, end - until],
  };
}

export function salesFor(role: Role, period: Traffic["current"]) {
  return {
    completed: period.completed_orders,
    ...(can(role, "analytics.view") ? { average: period.aov_tzs } : {}),
  };
}
