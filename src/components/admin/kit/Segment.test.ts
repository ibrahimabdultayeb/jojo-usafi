import { describe, expect, it } from "vitest";
import { revealOffset, visibleEdges } from "./segmentLayout";

describe("admin Segment", () => {
  const strip = { left: 18, right: 372, width: 354 };
  it("shows only the edges with more choices to scroll to", () => {
    const edges = (scrollLeft: number, scrollWidth = 700) =>
      visibleEdges({ scrollLeft, clientWidth: 354, scrollWidth });
    expect(edges(0, 354)).toEqual({ left: false, right: false });
    expect(edges(0)).toEqual({ left: false, right: true });
    expect(edges(80)).toEqual({ left: true, right: true });
    expect(edges(345.8)).toEqual({ left: true, right: false });
  });
  it("reveals the checked item beyond the fade without moving one already in view", () => {
    expect(revealOffset(strip, { left: 200, right: 300, width: 100 })).toBe(0);
    expect(revealOffset(strip, { left: 300, right: 400.2, width: 100.2 })).toBe(47);
    expect(revealOffset(strip, { left: 10, right: 110, width: 100 })).toBe(-26);
  });
  it("centres a long translated label when both margins cannot fit", () => {
    expect(revealOffset(strip, { left: 18, right: 368, width: 350 })).toBe(-2);
  });
});
