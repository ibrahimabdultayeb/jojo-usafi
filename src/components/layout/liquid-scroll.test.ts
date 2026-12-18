import { describe, expect, it } from "vitest";
import { inset, scrollProgress, stretchStep, trackOffset } from "./liquid-scroll";

describe("liquid page scrollbar", () => {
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

  it("responds to speed, caps jumps and ignores direction", () => {
    const step = (px: number) => stretchStep(0, 0, px, 16).stretch;
    expect(step(10)).toBeLessThan(step(30));
    expect(step(-30)).toBe(step(30));
    expect(step(12000)).toBe(step(50));
    expect(stretchStep(0, 0, 10, 0).stretch).toBeGreaterThan(0);
  });

  it("wobbles and settles even with irregular frame timing", () => {
    let state = { stretch: 0, velocity: 0 };
    let minimum = 0;
    for (let i = 0; i < 120; i++) {
      state = stretchStep(state.stretch, state.velocity, i < 12 ? 100 : 0, i === 15 ? 300 : 16);
      minimum = Math.min(state.stretch, minimum);
      expect(Math.abs(state.stretch)).toBeLessThan(0.45);
    }
    expect(minimum).toBeLessThan(0);
    expect(state).toEqual({ stretch: 0, velocity: 0 });
  });
});
