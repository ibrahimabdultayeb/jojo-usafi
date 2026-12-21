/**
 * The Progress page's Service section (analytics plan F10, slice S12), as plain data.
 *
 * Pure: no React, no database. S12's reader supplies delivery weeks, S2's rows
 * supply each week's trading coverage, and the scorecard supplies the selected
 * week, the verdict hold and its own "Delivered first time" row, so the overall
 * figure here is the scorecard's, never a second calculation. Honesty rules:
 * - a zone gets a first-time percentage only with 20 or more orders sent out
 *   that week (the database withholds the rate below that); without a rate it
 *   gets no verdict either, only counts ("7 of 9");
 * - a zone with a rate is judged by S1 against its own history, so S1's rate
 *   minimums (30 in each period, 5 expected failures) can still say "Too early";
 * - a trip time needs at least 10 timed deliveries, S1's minimum for a median;
 * - reason shares are percentages only with 20 or more failed attempts.
 * There is no money anywhere in this section, for any role.
 */
import type { ProgressRow } from "@/lib/admin/progress";
import { REASONS, ZONE_MIN_SENT, type DeliveryWeek, type ReasonCode } from "@/lib/admin/delivery";
import { coverageReason, judgeWeek, RULES, type CoverageState, type Entry, type ShopDate } from "@/lib/admin/progress/index";
import { comparison, displayState, type Comparison, type ReasonRef, type ScoreRow, type Scorecard } from "./scorecard-model";

/** First-time delivery success: higher is better. */
const METRIC = { kind: "rate", better: "higher" } as const;
/** Zones listed before "Show all". */
export const ZONE_LIMIT = 8;
/** Reason shares become percentages from this many failed attempts. */
export const SHARE_MIN_FAILED = ZONE_MIN_SENT;

export type ZoneRow = {
  id: string | null;
  /** The zone's name from its latest order snapshot; null for orders without a zone. */
  name: string | null;
  sent: number;
  firstTime: number;
  /** Delivered first time ÷ sent, only with 20 or more sent. Otherwise counts only. */
  rate: number | null;
  attempts: number;
  retries: number;
  failed: number;
  notReturned: number;
  /** Median minutes from the last dispatch to delivery, from at least 10 deliveries. */
  trip: { minutes: number; n: number } | null;
  /** This zone's failed attempts by reason, most first. */
  reasons: { reason: ReasonCode; failed: number }[];
  /** Always null without a rate: a small zone is never judged. */
  verdict: Comparison | null;
};
export type ReasonRow = { reason: ReasonCode; failed: number; notReturned: number; share: number | null };
export type Totals = Pick<DeliveryWeek, "sent" | "firstTime" | "attempts" | "retries" | "failed" | "notReturned">;
export type Service = {
  week: ShopDate;
  /** The week's trading coverage, as the scorecard draws it. */
  state: CoverageState;
  /** Set when the week cannot show deliveries at all (not trading yet, not started). */
  empty: ReasonRef | null;
  /** The scorecard's own "Delivered first time" row for this week. */
  overall: ScoreRow | null;
  totals: Totals;
  zones: ZoneRow[];
  reasons: ReasonRow[];
};

function zoneEntries(rows: ProgressRow[], weeks: DeliveryWeek[], id: string | null): Entry[] {
  return rows.map((row, i) => {
    const zone = weeks[i].zones.find(z => z.id === id);
    return { cell: row.coverage.trading, sample: { kind: "rate", hits: zone?.firstTime ?? 0, total: zone?.sent ?? 0 } };
  });
}

/**
 * Build the Service section for the scorecard's selected week. `rows` are the
 * scorecard's S2 weeks and `weeks` the delivery weeks for exactly the same
 * span, both oldest first; anything else is a contract error.
 */
export function buildService({ card, rows, weeks }: { card: Scorecard; rows: ProgressRow[]; weeks: DeliveryWeek[] }): Service {
  if (weeks.length !== rows.length || weeks.some((w, i) => w.start !== rows[i].start)) {
    throw new Error("Delivery weeks do not match the scorecard's");
  }
  const index = rows.findIndex(r => r.start === card.selected);
  if (index < 0) throw new Error("Selected week is not in the scorecard");
  const row = rows[index], week = weeks[index];
  const cell = row.coverage.trading;
  const hold = card.verdictsFrom !== null;
  const nothing = cell.state === "notTrading" || cell.why === "future";
  const why = nothing ? coverageReason(cell) : null;

  // A zone is listed when something was sent out, attempted or failed that week.
  // One with only deliveries completed (sent the week before) has nothing to show.
  const zones = week.zones.filter(z => z.sent + z.attempts + z.failed > 0).map((z): ZoneRow => {
    const judged = z.rate === null ? null : judgeWeek(METRIC, zoneEntries(rows, weeks, z.id), { at: card.selected });
    return {
      id: z.id, name: z.name, sent: z.sent, firstTime: z.firstTime, rate: z.rate,
      attempts: z.attempts, retries: z.retries, failed: z.failed, notReturned: z.notReturned,
      trip: z.tripMinutes !== null && z.trips >= RULES.medianTime.minN ? { minutes: z.tripMinutes, n: z.trips } : null,
      reasons: REASONS.flatMap(reason => z.reasons[reason] ? [{ reason, failed: z.reasons[reason]! }] : [])
        .sort((a, b) => b.failed - a.failed),
      verdict: judged && comparison(judged.headline, hold, "deliveries"),
    };
  });

  return {
    week: card.selected,
    state: displayState(cell, row.settings),
    empty: why && { key: why.reason, values: why.values },
    overall: card.rows.find(r => r.id === "firstTimeDelivery") ?? null,
    totals: {
      sent: week.sent, firstTime: week.firstTime, attempts: week.attempts,
      retries: week.retries, failed: week.failed, notReturned: week.notReturned,
    },
    zones: nothing ? [] : zones,
    reasons: week.reasons.map(r => ({ ...r, share: week.failed >= SHARE_MIN_FAILED ? r.failed / week.failed : null })),
  };
}
