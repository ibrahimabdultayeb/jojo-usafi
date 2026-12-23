import type { OrderState } from "@/lib/domain/orders";

/**
 * Where an order is on the customer's four-stage timeline (Track Order, redesign of
 * 23 Dec 2026). The stages are the shop's own: Order Received, Being Prepared, Out For
 * Delivery, Delivered & Paid (`t.track.stage1..4`). The mapping uses ONLY the order's
 * real state — no times are shown, so none can be invented.
 *
 * - new, awaiting_confirmation, confirmed: the shop has the order (stage 1 is current;
 *   the status line says which of the three it is).
 * - preparing: stage 2. out_for_delivery: stage 3.
 * - delivery_failed: stage 3 did not succeed ("problem"); it can still go out again.
 * - completed: every stage done (a completed order is paid — a database rule).
 * - cancelled: no timeline at all; the page says the order was cancelled.
 */
export type StageMark = "done" | "now" | "next" | "problem";

export interface TrackStages {
  readonly cancelled: boolean;
  /** One mark per stage, in order. Empty when cancelled. */
  readonly marks: readonly StageMark[];
}

const CURRENT: Record<Exclude<OrderState, "cancelled" | "completed" | "delivery_failed">, number> = {
  new: 0,
  awaiting_confirmation: 0,
  confirmed: 0,
  preparing: 1,
  out_for_delivery: 2,
};

export const STAGE_COUNT = 4;

export function trackStages(state: string): TrackStages {
  if (state === "cancelled") return { cancelled: true, marks: [] };
  if (state === "completed") return { cancelled: false, marks: Array<StageMark>(STAGE_COUNT).fill("done") };
  if (state === "delivery_failed") return { cancelled: false, marks: ["done", "done", "problem", "next"] };
  // An unknown state (should never happen) shows the first stage rather than guessing further.
  const now = CURRENT[state as keyof typeof CURRENT] ?? 0;
  return {
    cancelled: false,
    marks: Array.from({ length: STAGE_COUNT }, (_, i) => (i < now ? "done" : i === now ? "now" : "next")),
  };
}
