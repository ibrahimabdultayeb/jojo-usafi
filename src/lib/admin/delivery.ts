/**
 * Delivery by zone and reason (analytics plan F10, slice S12): the contract of
 * `jojo_delivery_performance(p_from, p_to)`, as a zod schema. Pure, so the
 * server reader and the Progress model share one definition.
 *
 * Counting rules (enforced by the database, checked again here):
 * - every dispatch is an attempt; a retried order counts EACH failed attempt;
 * - "delivered first time" is S2's rule: first sent that week, completed and
 *   paid, never failed. Its totals equal the scorecard's;
 * - reasons are the picklist codes; unknown text arrives as "other" (DQ6);
 * - a zone's first-time rate exists only with 20 or more orders sent (F10).
 * No money of any kind is returned, for any role.
 */
import { z } from "zod";
import { addDays } from "./progress/index";

/** The picklist order of DELIVERY_FAILURE_REASONS in model.ts, and of `failureReasons` labels. */
export const REASONS = ["nobody", "postponed", "address", "refused", "other"] as const;
export type ReasonCode = typeof REASONS[number];

/** F10: a zone's success rate (and so a verdict) needs this many orders sent out in the week. */
export const ZONE_MIN_SENT = 20;

const count = z.number().int().nonnegative();
const date = z.iso.date();
const reason = z.enum(REASONS);
const sum = (values: Iterable<number>) => [...values].reduce((a, b) => a + b, 0);

const zone = z.object({
  id: z.uuid().nullable(),
  name: z.string().min(1).nullable(),
  sent: count, firstTime: count,
  rate: z.number().min(0).max(1).nullable(),
  attempts: count, retries: count, failed: count, notReturned: count,
  trips: count, tripMinutes: z.number().nonnegative().nullable(),
  /** Only the reasons this zone had, each counted at least once. */
  reasons: z.partialRecord(reason, count.positive()),
}).refine(x => x.firstTime <= x.sent && x.retries <= x.attempts && x.notReturned <= x.failed
  && (x.rate === null) === (x.sent < ZONE_MIN_SENT)
  && (x.rate === null || Math.abs(x.rate - x.firstTime / x.sent) < 1e-5)
  && (x.tripMinutes === null) === (x.trips === 0)
  && sum(Object.values(x.reasons)) === x.failed
  && (x.id === null) === (x.name === null), { message: "Inconsistent delivery zone" });

export const deliveryWeek = z.object({
  start: date, end: date,
  sent: count, firstTime: count, attempts: count, retries: count, failed: count, notReturned: count,
  reasons: z.array(z.object({ reason, failed: count, notReturned: count })).length(REASONS.length),
  zones: z.array(zone),
}).refine(w => w.end === addDays(w.start, 7)
  && w.reasons.every((r, i) => r.reason === REASONS[i] && r.notReturned <= r.failed)
  && sum(w.reasons.map(r => r.failed)) === w.failed
  && sum(w.reasons.map(r => r.notReturned)) === w.notReturned
  && (["sent", "firstTime", "attempts", "retries", "failed", "notReturned"] as const)
    .every(key => sum(w.zones.map(z => z[key])) === w[key])
  && new Set(w.zones.map(z => z.id)).size === w.zones.length, { message: "Inconsistent delivery week" });

export type DeliveryWeek = z.infer<typeof deliveryWeek>;
export type DeliveryZone = DeliveryWeek["zones"][number];
