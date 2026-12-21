import type { AnalyticsReports } from "./analytics";
import { campaignRate, type CampaignRate } from "./campaigns";

/**
 * Product opportunities (analytics plan F12, slice S16): products that draw interest but
 * don't sell, with what to check. The database (`jojo_analytics_product_opportunities`)
 * counts; the flags are decided here, once, with the plan's thresholds. Below them a
 * product is simply not flagged: small numbers say nothing.
 *
 * Every comparison is made in whole numbers (shares as percentages), so a boundary such
 * as "exactly 30% of adds" can never be tipped by floating-point rounding.
 */
export const OPPORTUNITY_RULES = {
  /** "Viewed often, rarely added": 30+ viewing sessions and an add rate below half the shop's. */
  rarelyAdded: { minViewed: 30, belowShopPercent: 50 },
  /** "Out of stock while viewed", as the Overview alert (F3): none available, and 10+ views in 7 days or 3+ today. */
  outOfStock: { maxAvailable: 0, minViewsWeek: 10, minViewsToday: 3 },
  /** "Often removed from cart": 5+ removals, and removals at least 30% of adds. */
  removed: { minRemovals: 5, ofAddsPercent: 30 },
} as const;

/** In the order rows are listed: something to do today first. */
export const FLAGS = ["outOfStock", "rarelyAdded", "removed"] as const;
export type Flag = typeof FLAGS[number];

type Report = AnalyticsReports["jojo_analytics_product_opportunities"];
export type OpportunityProduct = Report["products"][number];
export type ShopAddRate = {
  /** Product-sessions that viewed a product, across every product. */
  viewed: number;
  /** Of those, the ones that also added that product to the cart. */
  added: number;
  /** For display only, under the plan's rule for a rate (§3.2). */
  rate: CampaignRate;
};
export type Opportunity = OpportunityProduct & { flags: Flag[] };

/** The shop's add rate for the same period and filters: all products' viewing sessions together. */
export function shopAddRate(products: readonly OpportunityProduct[]): ShopAddRate {
  const viewed = products.reduce((sum, p) => sum + p.viewed, 0);
  const added = products.reduce((sum, p) => sum + p.viewed_added, 0);
  return { viewed, added, rate: campaignRate(viewed, added) };
}

export function flagsOf(p: OpportunityProduct, shop: Pick<ShopAddRate, "viewed" | "added">): Flag[] {
  const { rarelyAdded, outOfStock, removed } = OPPORTUNITY_RULES;
  const flags: Flag[] = [];
  if (p.available !== null && p.available <= outOfStock.maxAvailable
    && (p.views_7d >= outOfStock.minViewsWeek || p.views_today >= outOfStock.minViewsToday)) flags.push("outOfStock");
  // viewed_added / viewed < 50% × shop.added / shop.viewed, multiplied out.
  if (p.viewed >= rarelyAdded.minViewed && shop.viewed > 0
    && 100 * p.viewed_added * shop.viewed < rarelyAdded.belowShopPercent * shop.added * p.viewed) flags.push("rarelyAdded");
  if (p.removals >= removed.minRemovals && 100 * p.removals >= removed.ofAddsPercent * p.adds) flags.push("removed");
  return flags;
}

/** The flagged products, most urgent flag first, then the most viewed. */
export function opportunities(report: Report): { shop: ShopAddRate; rows: Opportunity[] } {
  const shop = shopAddRate(report.products);
  const first = (row: Opportunity) => FLAGS.indexOf(row.flags[0]);
  const rows = report.products.map(p => ({ ...p, flags: flagsOf(p, shop) }))
    .filter(row => row.flags.length > 0)
    .sort((a, b) => first(a) - first(b) || b.viewed - a.viewed || b.views_7d - a.views_7d || a.sku.localeCompare(b.sku));
  return { shop, rows };
}
