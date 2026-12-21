import type { AnalyticsReports } from "./analytics";
import { CAMPAIGNS } from "@/lib/analytics/campaign";
import { campaignRate, type CampaignRate } from "./campaigns";
import { devices, sources, type FunnelSplit } from "./journey";
import { compareSamples } from "./progress/rules";

/**
 * Buying steps split by one dimension, where visitors leave, and checkouts started with
 * a cart but never sent (analytics plan F13 and F15, slice S15). The database
 * (`jojo_analytics_funnel_by`) does the counting and merges groups under 30 sessions into
 * "Other"; this module only decides what may be shown.
 *
 * A percentage follows the plan's rule for a rate (§3.2), the same one as the tagged-link
 * rows (S14): at least 30 in the denominator and at least 5 of each outcome. Below that
 * the screen shows "Too early to tell" and keeps the plain counts.
 */
export const EXIT_PAGES = ["/", "/shop", "/product", "/cart", "/checkout", "/contact", "/track-order"] as const;
export type ExitPage = typeof EXIT_PAGES[number];
/** The campaign split's group for sessions that did not land on a tagged link. */
export const UNTAGGED = "untagged";
/** Every group value the database can return for each split. */
export const SPLIT_VALUES: Record<FunnelSplit, readonly string[]> = {
  source: sources, device: devices, locale: ["en", "sw"], campaign: [...CAMPAIGNS, UNTAGGED],
};
export const STEPS = ["product_view", "cart_add", "checkout_start", "order_placed"] as const;
export type Step = typeof STEPS[number];

type Report = AnalyticsReports["jojo_analytics_funnel_by"];
export type Tally = Omit<Report["groups"][number], "group">;
const FIELDS = ["sessions", ...STEPS, "checkout_with_cart", "abandoned"] as const;

/** One step of one row: how many reached it, out of how many at the step before. */
export type Cell = {
  step: Step; count: number; base: number; rate: CampaignRate;
  /** This group's weakest step, against all other sessions, when §3.2 calls the gap real. */
  weakest: boolean;
};
export type SplitRow = {
  /** The group's value, or null for "Other": the groups under 30 sessions, named in `members`. */
  group: string | null; members: string[]; sessions: number; cells: Cell[];
  /** F15: sessions that opened checkout after adding to the cart, and those that sent no order. */
  checkout: { reached: number; abandoned: number; rate: CampaignRate };
};

function combine(rows: readonly Tally[], sign: 1 | -1 = 1): Tally {
  return Object.fromEntries(FIELDS.map(field =>
    [field, rows.reduce((total, row, i) => total + (i && sign < 0 ? -row[field] : row[field]), 0)])) as Tally;
}
/** The step before each step; for product views, all sessions. */
const before = (t: Tally, index: number) => index === 0 ? t.sessions : t[STEPS[index - 1]];

function toRow(group: string | null, members: string[], t: Tally): SplitRow {
  return {
    group, members, sessions: t.sessions,
    cells: STEPS.map((step, i) => ({ step, count: t[step], base: before(t, i), rate: campaignRate(before(t, i), t[step]), weakest: false })),
    checkout: { reached: t.checkout_with_cart, abandoned: t.abandoned, rate: campaignRate(t.checkout_with_cart, t.abandoned) },
  };
}

/** Everything the report counted: the groups plus Other. Equals the funnel report. */
export function splitTotals(report: Report): Tally {
  return combine([...report.groups, ...(report.other ? [report.other] : [])]);
}

/** Rows as the database ranked them (largest first), then Other, then nothing else. */
export function splitRows(report: Report): SplitRow[] {
  const total = splitTotals(report);
  const named = report.groups.map(group => {
    const row = toRow(group.group, [], group);
    const rest = combine([total, group], -1);
    let worst: Cell | null = null;
    let worstBy = 0;
    for (const [i, cell] of row.cells.entries()) {
      if (!cell.rate.ok) continue; // never call a step weak without showing its rate
      const verdict = compareSamples({ kind: "rate", hits: cell.count, total: cell.base },
        { kind: "rate", hits: rest[STEPS[i]], total: before(rest, i) });
      if (verdict.ok && verdict.real && verdict.direction === "down" && verdict.relative < worstBy) {
        worst = cell;
        worstBy = verdict.relative;
      }
    }
    if (worst) worst.weakest = true;
    return row;
  });
  return report.other ? [...named, toRow(null, report.other.members, report.other)] : named;
}

/** The whole period's checkout detail (F15), summed over every group. */
export function checkoutTotal(report: Report): SplitRow["checkout"] {
  return toRow(null, [], splitTotals(report)).checkout;
}

export type ExitRow = { path: ExitPage; sessions: number; share: CampaignRate };
/** Sessions without an order by their last page, with a share only when §3.2 allows. */
export function exitRows(report: Report): { total: number; rows: ExitRow[] } {
  const total = report.exits.reduce((sum, row) => sum + row.sessions, 0);
  return { total, rows: report.exits.map(row => ({ path: row.path, sessions: row.sessions, share: campaignRate(total, row.sessions) })) };
}
