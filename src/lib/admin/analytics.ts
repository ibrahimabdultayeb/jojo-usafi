import "server-only";
import { z } from "zod";
import { getServerSupabase } from "@/lib/supabase/server";
import type { DashboardRange } from "./dashboard";
import type { Device, Source } from "@/lib/analytics/tracker";
import { CAMPAIGNS, type Campaign } from "@/lib/analytics/campaign";
import { FUNNEL_SPLITS, type FunnelSplit } from "./journey";
import { EXIT_PAGES, SPLIT_VALUES } from "./funnel-split";

/** `campaign` (S0c) keeps only visits that landed on that tagged link. */
export type AnalyticsFilters = { category?: string; zone?: string; source?: Source; device?: Device; campaign?: Campaign };
export type AnalyticsRange = DashboardRange & AnalyticsFilters;
const instant = z.iso.datetime({ offset: true });
const exclusion = z.object({ starts_at: instant, ends_at: instant })
  .refine(window => Date.parse(window.starts_at) < Date.parse(window.ends_at));
const metadata = z.object({
  // Older databases omit this field until the Lead applies the migration.
  exclusions: z.array(exclusion).optional(),
  tracking_since: z.string().nullable(), retained_from: z.string(), refreshed_at: z.string(),
  from: z.string(), to: z.string(), time_zone: z.literal("Africa/Dar_es_Salaam"),
});
const count = z.number().int().nonnegative();
const rate = z.number().min(0).max(1).nullable();
const period = z.object({
  sessions: count, sessions_with_order: count, conversion: rate, completed_orders: count,
  aov_tzs: count.nullable().optional(),
});
const search = z.object({ query: z.string(), searches: count });
const totals = z.object({
  category: z.string().nullable(), views: count, adds: count, added_units: count, purchased_units: count,
});
// S16: one product's interest and sales for the Opportunities tab (plan F12). The price
// change is sent to the Owner and Manager only, so it is optional here.
const opportunity = z.object({
  product_id: z.uuid(), sku: z.string(), name: z.string(),
  viewed: count, viewed_added: count, adds: count, removals: count, units: count,
  available: z.number().int().nullable(), views_7d: count, views_today: count,
  price_changed_at: instant.nullable().optional(),
}).refine(p => p.viewed_added <= p.viewed && p.views_today <= p.views_7d);
// S15: one group's buying steps, plus its checkouts with a cart and those never sent (F15).
const tally = z.object({
  sessions: count, product_view: count, cart_add: count, checkout_start: count, order_placed: count,
  checkout_with_cart: count, abandoned: count,
});
const reports = {
  jojo_analytics_overview: metadata.extend({ current: period, previous: period }),
  jojo_analytics_sources_devices: metadata.extend({
    sources: z.array(z.object({ source: z.string(), sessions: count })),
    devices: z.array(z.object({ device: z.string(), sessions: count })),
    // Tagged-link visits by label (S0c). Older databases omit it until the Lead applies the migration.
    campaigns: z.array(z.object({ campaign: z.enum(CAMPAIGNS), sessions: count, sessions_with_order: count })).optional(),
  }),
  jojo_analytics_top_pages: metadata.extend({
    pages: z.array(z.object({ path: z.string(), locale: z.string(), sessions: count })),
  }),
  jojo_analytics_searches: metadata.extend({
    total: count, zero_total: count, unlabelled: count, top: z.array(search), zero_results: z.array(search),
  }),
  jojo_analytics_funnel: metadata.extend({
    product_view: count, cart_add: count, checkout_start: count, order_placed: count,
    drop_off: z.object({ product_view: count, cart_add: count, checkout_start: count }),
  }),
  jojo_analytics_products: metadata.extend({
    products: z.array(totals.extend({ sku: z.string() })), categories: z.array(totals),
  }),
  jojo_analytics_customers: metadata.extend({
    purchasers: count, new_purchasers: count, returning_purchasers: count,
    repeat_purchasers: count, repeat_purchase_rate: rate,
  }),
  // S15 (plan F13/F15). Groups and members must be values the split can produce.
  jojo_analytics_funnel_by: metadata.extend({
    dimension: z.enum(FUNNEL_SPLITS), min_sessions: count,
    groups: z.array(tally.extend({ group: z.string() })),
    other: tally.extend({ members: z.array(z.string()).min(1) }).nullable(),
    exits: z.array(z.object({ path: z.enum(EXIT_PAGES), sessions: count })),
  }).refine(report => [...report.groups.map(row => row.group), ...report.other?.members ?? []]
    .every(value => SPLIT_VALUES[report.dimension].includes(value))),
  // S16 (plan F12). `clean_from`: when the out-of-stock views began to count (null: not yet).
  jojo_analytics_product_opportunities: metadata.extend({
    clean_from: instant.nullable(), products: z.array(opportunity),
  }),
};
export type AnalyticsReports = { [K in keyof typeof reports]: z.infer<(typeof reports)[K]> };

// Use parseOverviewRange(...).query for inclusive EAT calendar selections.
// null means unavailable, including contract drift. Never invent an empty result.
async function read<K extends keyof AnalyticsReports>(name: K, range: AnalyticsRange,
  extra: Record<string, string> = {}): Promise<AnalyticsReports[K] | null> {
  try {
    const db = await getServerSupabase();
    // p_campaign is sent only when filtering, so unfiltered reports also work on a
    // database that does not have the S0c migration yet.
    const { data, error } = await db.rpc(name, {
      p_from: range.from, p_to: range.to, p_category: range.category, p_zone: range.zone,
      p_source: range.source, p_device: range.device,
      ...(range.campaign ? { p_campaign: range.campaign } : {}), ...extra,
    });
    if (error) return null;
    const parsed = reports[name].safeParse(data);
    return parsed.success ? parsed.data as AnalyticsReports[K] : null;
  } catch {
    return null;
  }
}
function reader<K extends Exclude<keyof AnalyticsReports, "jojo_analytics_funnel_by">>(name: K) {
  return (range: AnalyticsRange) => read(name, range);
}

export const getAnalyticsOverview = reader("jojo_analytics_overview");
export const getAnalyticsSourcesDevices = reader("jojo_analytics_sources_devices");
export const getAnalyticsTopPages = reader("jojo_analytics_top_pages");
export const getAnalyticsSearches = reader("jojo_analytics_searches");
export const getAnalyticsFunnel = reader("jojo_analytics_funnel");
export const getAnalyticsProducts = reader("jojo_analytics_products");
export const getAnalyticsCustomers = reader("jojo_analytics_customers");
/** Per-product interest, removals, sales and stock for the Opportunities tab (S16). */
export const getAnalyticsProductOpportunities = reader("jojo_analytics_product_opportunities");
/** The buying steps split by `dimension`, exit pages and abandoned checkouts (S15). */
export const getAnalyticsFunnelBy = (range: AnalyticsRange, dimension: FunnelSplit) =>
  read("jojo_analytics_funnel_by", range, { p_dimension: dimension });
