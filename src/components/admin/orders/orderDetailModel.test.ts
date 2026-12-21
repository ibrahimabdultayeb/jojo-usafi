import { describe, expect, it } from "vitest";
import type { OrderStage, TimelineEntry } from "@/lib/admin/model";
import { initials, stageTone, telHref, timelineSteps } from "./orderDetailModel";

const placed = "2026-12-20T09:12:00Z";
const event = (stage: OrderStage, at: string, by = "Proof Owner"): TimelineEntry => ({ label: stage, at, by, done: true, stage });
const note: TimelineEntry = { label: "Note added", at: "2026-12-20T09:20:00Z", by: "Juma", done: true };
const states = (steps: ReturnType<typeof timelineSteps>) => steps.map(step => `${step.stage}:${step.state}`);

describe("order timeline steps", () => {
  it("marks reached stages done, the current one now and the rest next", () => {
    const steps = timelineSteps({ stage: "preparing", placed }, [
      event("new", placed, "Website"), event("awaiting_confirmation", "2026-12-20T09:14:00Z"),
      event("confirmed", "2026-12-20T09:31:00Z"), note, event("preparing", "2026-12-20T09:40:00Z", "Juma"),
    ]);
    expect(states(steps)).toEqual(["new:done", "awaiting_confirmation:done", "confirmed:done", "preparing:now", "out_for_delivery:next", "completed:next"]);
    expect(steps[3]).toMatchObject({ at: "2026-12-20T09:40:00Z", by: "Juma", glyph: "arc", progress: .6 });
    expect(steps[4]).toEqual({ stage: "out_for_delivery", state: "next", glyph: "idle" });
  });

  it("never claims a stage the order skipped", () => {
    const steps = timelineSteps({ stage: "confirmed", placed }, [event("confirmed", "2026-12-20T09:31:00Z")]);
    expect(states(steps).slice(0, 3)).toEqual(["new:done", "awaiting_confirmation:skipped", "confirmed:now"]);
    expect(steps[0]).toMatchObject({ at: placed });
    expect(steps[1].at).toBeUndefined();
  });

  it("a new order is waiting (ring), with the placement time", () => {
    const [first] = timelineSteps({ stage: "new", placed }, []);
    expect(first).toEqual({ stage: "new", state: "now", at: placed, glyph: "ring" });
  });

  it("a completed order is done all the way", () => {
    const steps = timelineSteps({ stage: "completed", placed }, [event("confirmed", placed), event("preparing", placed), event("out_for_delivery", placed), event("completed", placed)]);
    expect(steps.every(step => step.state === "done" || step.state === "skipped")).toBe(true);
    expect(steps.at(-1)).toMatchObject({ stage: "completed", state: "done", glyph: "tick" });
  });

  it("a cancelled order stops after the last stage it reached", () => {
    const steps = timelineSteps({ stage: "cancelled", placed }, [event("confirmed", placed), event("cancelled", "2026-12-20T10:00:00Z", "Proof Owner")]);
    expect(states(steps)).toEqual(["new:done", "awaiting_confirmation:skipped", "confirmed:done", "cancelled:stopped"]);
    expect(steps.at(-1)).toMatchObject({ glyph: "error", at: "2026-12-20T10:00:00Z", by: "Proof Owner" });
  });

  it("a failed delivery stops after out for delivery, and a resend returns to the usual path", () => {
    const sent = [event("confirmed", placed), event("preparing", placed), event("out_for_delivery", "2026-12-20T10:00:00Z")];
    const failed = timelineSteps({ stage: "delivery_failed", placed }, [...sent, event("delivery_failed", "2026-12-20T11:00:00Z")]);
    expect(states(failed).slice(-2)).toEqual(["out_for_delivery:done", "delivery_failed:stopped"]);
    const again = timelineSteps({ stage: "out_for_delivery", placed }, [...sent, event("delivery_failed", "2026-12-20T11:00:00Z"), event("out_for_delivery", "2026-12-20T12:00:00Z")]);
    expect(again[4]).toMatchObject({ state: "now", at: "2026-12-20T12:00:00Z", glyph: "arc", progress: .85 });
  });
});

describe("order page helpers", () => {
  it("uses the Orders list tones", () => {
    expect(stageTone("new")).toBe("warning");
    expect(stageTone("awaiting_confirmation")).toBe("warning");
    expect(stageTone("preparing")).toBe("info");
    expect(stageTone("completed")).toBe("success");
    expect(stageTone("delivery_failed")).toBe("danger");
    expect(stageTone("cancelled")).toBe("neutral");
  });

  it("makes initials and phone links", () => {
    expect(initials("Neema  Kimaro Juma")).toBe("NK");
    expect(initials("juma")).toBe("J");
    expect(telHref("+255 754 318 902")).toBe("tel:+255754318902");
  });
});
