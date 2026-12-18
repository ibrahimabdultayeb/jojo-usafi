import { describe, expect, it } from "vitest";
import { inset, scrollProgress, pageDelta, trackOffset } from "./liquid-scroll";

describe("bubble page scrollbar", () => {
  it("clamps overscroll and handles short documents and tracks", () => {
    expect(scrollProgress(-10, 300)).toBe(0);
    expect(scrollProgress(301, 300)).toBe(1);
    expect(scrollProgress(50, 0)).toBe(0);
    expect(trackOffset(20, 30, 1000)).toBe(0);
    expect(trackOffset(400, 800, -1)).toBe(0);
    expect(trackOffset(900, 800, 1000)).toBe(1000);
  });

  it("maps a grab back to the original offset including both ends", () => {
    for (const offset of [0, 1, 254, 12485]) {
      const y = inset + scrollProgress(offset, 12485) * (900 - inset * 2);
      expect(trackOffset(y, 900, 12485)).toBeCloseTo(offset);
    }
  });

  it("keeps the entire 56px capsule draggable and pages beyond either edge", () => {
    expect(inset).toBe(34);
    for (const distance of [-28, 0, 28]) expect(pageDelta(distance, 800)).toBe(0);
    expect(pageDelta(-29, 800)).toBe(-720);
    expect(pageDelta(500, 800)).toBe(720);
  });
});
