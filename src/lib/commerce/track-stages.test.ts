import { describe, expect, it } from "vitest";
import { ORDER_STATES } from "@/lib/domain/orders";
import { STAGE_COUNT, trackStages } from "./track-stages";

describe("Track Order stages come only from the order's real state", () => {
  it.each([
    ["new", ["now", "next", "next", "next"]],
    ["awaiting_confirmation", ["now", "next", "next", "next"]],
    ["confirmed", ["now", "next", "next", "next"]],
    ["preparing", ["done", "now", "next", "next"]],
    ["out_for_delivery", ["done", "done", "now", "next"]],
    ["delivery_failed", ["done", "done", "problem", "next"]],
    ["completed", ["done", "done", "done", "done"]],
  ])("%s", (state, marks) => {
    expect(trackStages(state)).toEqual({ cancelled: false, marks });
  });

  it("a cancelled order has no timeline", () => {
    expect(trackStages("cancelled")).toEqual({ cancelled: true, marks: [] });
  });

  it("covers every one of the shop's eight states, with at most one current stage", () => {
    for (const state of ORDER_STATES) {
      const { cancelled, marks } = trackStages(state);
      if (cancelled) continue;
      expect(marks).toHaveLength(STAGE_COUNT);
      expect(marks.filter(mark => mark === "now" || mark === "problem").length).toBeLessThanOrEqual(1);
      // Done stages always come first: the timeline never skips ahead.
      expect(marks.join(",")).toMatch(/^(done,)*(now|problem|done)?(,next)*$/);
    }
  });

  it("an unknown state shows only the first stage instead of guessing", () => {
    expect(trackStages("mystery").marks).toEqual(["now", "next", "next", "next"]);
  });
});
