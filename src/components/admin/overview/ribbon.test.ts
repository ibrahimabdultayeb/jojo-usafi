import { expect, it } from "vitest";
import { ribbonScale, trace } from "./ribbon";

it("draws the same value at the same height across both periods, including losses", () => {
  const previous = [-10, 0, 30, null];
  const scale = ribbonScale([20, 30, 10, -15], previous);
  const ghost = trace(previous, scale);
  expect(ghost.zero).toBeCloseTo(scale.position(0));
  expect(ghost.y[0]).toBeGreaterThan(ghost.zero);
  expect(ghost.y[2]).toBeCloseTo(scale.position(30));
  expect(ghost.y[3]).toBeNull();
  expect(scale.ticks).toContain(0);
});

it("keeps zero at the baseline for an empty series and supports a one-day comparison", () => {
  const scale = ribbonScale([0], [0]);
  expect(scale.position(0)).toBe(100);
  expect(trace([0], scale).stroke).toBe("M0 100H1000");
  expect(trace([null], scale).stroke).toBe("");
});
