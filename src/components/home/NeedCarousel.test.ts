import { describe, expect, it } from "vitest";
import { needIndex } from "./NeedCarousel";

describe("Shop by Need scroll stops", () => {
  it("advances at the midpoint and clamps before entry and after release", () => {
    expect([-1, 0, 0.124, 0.125, 0.25, 0.5, 0.75, 0.875, 1, 2].map(p => needIndex(p, 5)))
      .toEqual([0, 0, 0, 1, 1, 2, 3, 4, 4, 4]);
  });

  it("uses the published category count", () => {
    expect([0, 0.5, 1].map(p => needIndex(p, 3))).toEqual([0, 1, 2]);
    expect(needIndex(1, 1)).toBe(0);
    expect(needIndex(1, 0)).toBe(0);
  });
});
