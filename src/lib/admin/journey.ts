import type { AnalyticsFilters, AnalyticsReports } from "./analytics";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import { overviewHref, type OverviewParams, type OverviewRange } from "./dashboard-range";
import { can, type Role } from "./permissions";

export const sources = ["direct", "search", "social", "referral", "campaign"] as const;
export const devices = ["mobile", "tablet", "desktop"] as const;
export const journeyPath = "/admin/more/analytics/website-journey";
export type Traffic = AnalyticsReports["jojo_analytics_overview"];
export type Coverage = Pick<Traffic, "tracking_since" | "retained_from" | "refreshed_at" | "exclusions">;

/**
 * "Split by" on the buying steps (analytics plan F13, slice S15): the database's
 * `p_dimension`. `locale` is the language the visit began in. Language is the default,
 * as in the plan's W6 sketch; the address carries `?split=` only for another choice.
 */
export const FUNNEL_SPLITS = ["source", "device", "locale", "campaign"] as const;
export type FunnelSplit = typeof FUNNEL_SPLITS[number];
export const DEFAULT_SPLIT: FunnelSplit = "locale";
export function parseSplit(params: OverviewParams): FunnelSplit {
  return FUNNEL_SPLITS.find(s => s === params.split) ?? DEFAULT_SPLIT;
}
/**
 * The Products card's open tab (S16): Top products by default, Opportunities as `?products=opportunities`,
 * so a refresh or a shared link opens the same tab. Any other value is the default.
 */
export const PRODUCT_TABS = ["rankings", "opportunities"] as const;
export type ProductTab = typeof PRODUCT_TABS[number];
export function parseProductTab(params: OverviewParams): ProductTab {
  return params.products === "opportunities" ? "opportunities" : "rankings";
}
/** The page's state in its address: the filters, plus the split and the Products tab when not the default. */
export type JourneyState = AnalyticsFilters & { split?: FunnelSplit; products?: ProductTab };

export function parseFilters(params: OverviewParams): AnalyticsFilters {
  const slug = (v: unknown) => typeof v === "string" && /^[a-z0-9-]{1,100}$/.test(v) ? v : undefined;
  return {
    source: sources.find(s => s === params.source), device: devices.find(d => d === params.device),
    zone: slug(params.zone), category: slug(params.category),
    // Tagged link (S14): only a label from the fixed list, never the address's own text.
    campaign: CAMPAIGNS.find(c => c === params.campaign),
  };
}
export function journeyHref(range: OverviewRange, locale: string, filters: JourneyState = {}) {
  const params = new URLSearchParams(overviewHref(range, locale).split("?")[1]);
  for (const [key, value] of Object.entries(filters)) {
    if (value && !(key === "split" && value === DEFAULT_SPLIT) && !(key === "products" && value === "rankings")) params.set(key, value);
  }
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
  const before = Math.min(end, Math.max(start, available));
  const until = Math.max(before, Math.min(end, last));

  // Walk the union of the gaps once. A window can cross the tracking,
  // retention, comparison or refresh boundary, or overlap another window.
  const windows = (meta.exclusions ?? []).map(window => ({
    start: Math.max(before, Date.parse(window.starts_at)),
    end: Math.min(until, Date.parse(window.ends_at)),
  })).filter(window => window.start < window.end).sort((a, b) => a.start - b.start);
  const tracked: { start: number; end: number }[] = [];
  let cursor = before;
  for (const window of windows) {
    if (cursor < window.start) tracked.push({ start: cursor, end: window.start });
    cursor = Math.max(cursor, window.end);
  }
  if (cursor < until) tracked.push({ start: cursor, end: until });

  const duration = tracked.reduce((sum, span) => sum + (span.end - span.start), 0);
  const excludedMs = until - before - duration;
  const observed = duration > 0;
  const hour = 3_600_000;
  const shortWeeklyGap = end - start === 7 * 24 * hour && excludedMs <= 3 * hour;
  // "missing" is the existing EN/SW "Not tracked" label. "untracked"
  // says "Not tracked yet", which only fits a period outside collection.
  const state = first >= end || start >= last ? "untracked"
    : retained >= end ? "expired" : !observed ? "missing"
    : available > start || (excludedMs > 0 && !shortWeeklyGap) ? "partial" : "covered";

  // The existing summary accepts three durations. Preserve the leading gap,
  // total observed time and remaining missing time. Keep exact intervals too.
  const leading = (tracked[0]?.start ?? until) - start;
  return {
    state, observed, excludedMs, tracked,
    since: available === Infinity || (state === "partial" && available <= start) ? null : new Date(available),
    spans: [leading, duration, end - start - leading - duration],
  } as const;
}

export function salesFor(role: Role, period: Traffic["current"]) {
  return {
    completed: period.completed_orders,
    ...(can(role, "analytics.view") ? { average: period.aov_tzs } : {}),
  };
}
