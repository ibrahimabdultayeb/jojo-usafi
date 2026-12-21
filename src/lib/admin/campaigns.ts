import type { Campaign } from "@/lib/analytics/campaign";
import { RULES } from "./progress/rules";

/**
 * Tagged-link rows for Website Journey (analytics plan W6, slice S14).
 *
 * A conversion rate is shown only with enough data, by the plan's rule for a rate
 * (§3.2): at least 30 sessions, and at least 5 of the rarer outcome (sessions with
 * an order, or without one). Below that the row says "Too early to tell" and why,
 * so a handful of visits never turns into a confident-looking percentage.
 */
export type CampaignRate =
  | { ok: true; rate: number }
  | { ok: false; reason: "sessions" | "orders" | "without"; count: number; needed: number };

export function campaignRate(sessions: number, orders: number): CampaignRate {
  const { minTotal, minExpected } = RULES.rate;
  if (sessions < minTotal) return { ok: false, reason: "sessions", count: sessions, needed: minTotal };
  if (orders < minExpected) return { ok: false, reason: "orders", count: orders, needed: minExpected };
  if (sessions - orders < minExpected) return { ok: false, reason: "without", count: sessions - orders, needed: minExpected };
  return { ok: true, rate: orders / sessions };
}

/** One row: a tagged link, or (campaign null) every session without one. */
export type CampaignRow = { campaign: Campaign | null; sessions: number; orders: number; rate: CampaignRate };

type Tagged = { campaign: Campaign; sessions: number; sessions_with_order: number };
type Totals = { sessions: number; sessions_with_order: number };

/**
 * Tagged rows as the database ranked them, then one "untagged" row for comparison
 * when the same period's totals are known. Both reports read the same sessions, so
 * the untagged numbers are the totals less the tagged ones.
 */
export function campaignRows(tagged: readonly Tagged[], totals: Totals | null): CampaignRow[] {
  const rows: CampaignRow[] = tagged.map(row => ({
    campaign: row.campaign, sessions: row.sessions, orders: row.sessions_with_order,
    rate: campaignRate(row.sessions, row.sessions_with_order),
  }));
  if (totals) {
    const sessions = Math.max(0, totals.sessions - tagged.reduce((sum, row) => sum + row.sessions, 0));
    const orders = Math.min(sessions, Math.max(0, totals.sessions_with_order - tagged.reduce((sum, row) => sum + row.sessions_with_order, 0)));
    if (sessions > 0) rows.push({ campaign: null, sessions, orders, rate: campaignRate(sessions, orders) });
  }
  return rows;
}
