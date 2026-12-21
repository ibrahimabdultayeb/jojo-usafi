/**
 * The single-order page (ADMIN-UI W3, docs/design/admin-mockups/order.html): plain
 * rules for the status chip and the delivery timeline, testable without a DOM.
 * Nothing here decides what is allowed — the server actions and database do.
 */
import type { AdminOrder, OrderStage, TimelineEntry } from "@/lib/admin/model";
import type { StatusGlyph, StatusTone } from "../kit/status";

export const ORDER_PATH: readonly OrderStage[] = ["new", "awaiting_confirmation", "confirmed", "preparing", "out_for_delivery", "completed"];

/** The arc a stage draws, shared with the Orders list (35 %, 60 %, 85 %). */
export const STAGE_PROGRESS: Partial<Record<OrderStage, number>> = { confirmed: .35, preparing: .6, out_for_delivery: .85 };

/** Same tones as the Orders list, so a status reads the same on both pages. */
export function stageTone(stage: OrderStage): StatusTone {
  if (stage === "new" || stage === "awaiting_confirmation") return "warning";
  if (stage === "cancelled") return "neutral";
  if (stage === "completed") return "success";
  if (stage === "delivery_failed") return "danger";
  return "info";
}

export type StepState = "done" | "now" | "next" | "skipped" | "stopped";
export interface TimelineStep {
  stage: OrderStage;
  state: StepState;
  at?: string;
  by?: string;
  glyph: StatusGlyph;
  progress?: number;
}

function glyphFor(stage: OrderStage, state: StepState): Pick<TimelineStep, "glyph" | "progress"> {
  if (state === "done") return { glyph: "tick" };
  if (state === "stopped") return { glyph: "error" };
  if (state === "now") return STAGE_PROGRESS[stage] ? { glyph: "arc", progress: STAGE_PROGRESS[stage] } : { glyph: "ring" };
  return { glyph: "idle" };
}

/**
 * One step per stage on the usual path, each with when it was reached and by whom
 * (the latest event that moved the order into it). A stage the order passed
 * without stopping at (for example straight from New to Confirmed) is "skipped",
 * never shown as done. A cancelled or failed order ends at the stage it stopped
 * from, followed by where it stopped.
 */
export function timelineSteps(order: Pick<AdminOrder, "stage" | "placed">, entries: readonly TimelineEntry[]): TimelineStep[] {
  const reached = new Map<OrderStage, TimelineEntry>();
  for (const entry of entries) if (entry.stage) reached.set(entry.stage, entry);
  const when = (stage: OrderStage) => {
    const entry = reached.get(stage);
    if (entry) return { at: entry.at, by: entry.by };
    return stage === "new" ? { at: order.placed } : {};
  };
  const step = (stage: OrderStage, state: StepState): TimelineStep =>
    ({ stage, state, ...(state === "next" || state === "skipped" ? {} : when(stage)), ...glyphFor(stage, state) });
  const passed = (stage: OrderStage) => stage === "new" || reached.has(stage);

  const current = ORDER_PATH.indexOf(order.stage);
  if (current >= 0) {
    return ORDER_PATH.map((stage, index) => {
      if (order.stage === "completed" || index < current) return step(stage, passed(stage) ? "done" : "skipped");
      return step(stage, index === current ? "now" : "next");
    });
  }

  let last = 0;
  ORDER_PATH.forEach((stage, index) => { if (reached.has(stage)) last = Math.max(last, index); });
  return [
    ...ORDER_PATH.slice(0, last + 1).map(stage => step(stage, passed(stage) ? "done" : "skipped")),
    step(order.stage, "stopped"),
  ];
}

/** Customer initials for the avatar: two letters at most, from the name as written. */
export function initials(name: string) {
  return name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

/** A phone number as a tel: link target (digits and a leading +). */
export function telHref(phone: string) {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}
