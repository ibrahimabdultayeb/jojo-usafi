import { describe, expect, it } from "vitest";
import { deliverySlots, notesWithTimeLimit, splitDeliveryTime, withDeliveryTime } from "./delivery-time";

describe("preferred delivery time", () => {
  it("defaults to unchanged instructions and offers half-hours through 18:00", () => {
    expect(deliverySlots.slice(0, 3)).toEqual(["", "08:00", "08:30"]);
    expect(deliverySlots).toHaveLength(22);
    expect(deliverySlots.at(-1)).toBe("18:00");
    expect(withDeliveryTime("Gate", "")).toBe("Gate");
  });
  it("restores every slot without appending twice on correction", () => {
    expect(withDeliveryTime("Gate", "09:30")).toBe("Gate\nPreferred delivery time: 09:30");
    for (const notes of ["", "Call first"]) for (const time of deliverySlots) {
      expect(splitDeliveryTime(withDeliveryTime(notes, time))).toEqual({ notes, time });
    }
  });
  it("reserves enough space for the suffix within the order limit", () => {
    expect(withDeliveryTime("a".repeat(notesWithTimeLimit), "18:00")).toHaveLength(400);
  });
  it("preserves unmatched free text", () => {
    const notes = "Preferred delivery time: 18:30";
    expect(splitDeliveryTime(notes)).toEqual({ notes, time: "" });
  });
});
