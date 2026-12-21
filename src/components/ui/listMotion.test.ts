import { expect, it } from "vitest";
import { nextRow, rowEntrance } from "./listMotion";

it("fades new staff rows in place and caps the row delay on long pages", () => {
  expect(rowEntrance(0, false).from).toEqual({ opacity: 0 });
  expect(rowEntrance(0, false).delay).toBe(0);
  expect(rowEntrance(1, false).delay).toBeGreaterThan(0);
  expect(rowEntrance(24, false).delay).toBe(120);
  expect(rowEntrance(250, false).delay).toBe(120);
  const ends = Array.from({ length: 25 }, (_, index) => {
    const { delay, duration } = rowEntrance(index, false);
    return delay + duration;
  });
  expect(new Set(ends)).toEqual(new Set([440]));
});

it("uses only a short fade with reduced motion", () => {
  expect(rowEntrance(24, true)).toEqual({ from: { opacity: 0 }, duration: 120, delay: 0 });
});

it("moves by row without wrapping past either boundary or selecting an empty list", () => {
  expect(nextRow("ArrowDown", -1, 25)).toBe(0);
  expect(nextRow("ArrowUp", -1, 25)).toBe(24);
  expect(nextRow("ArrowDown", 3, 25)).toBe(4);
  expect(nextRow("ArrowUp", 4, 25)).toBe(3);
  expect(nextRow("End", 1, 25)).toBe(24);
  expect(nextRow("Home", 12, 25)).toBe(0);
  expect(nextRow("ArrowDown", 24, 25)).toBe(24);
  expect(nextRow("ArrowUp", 0, 25)).toBe(0);
  expect(nextRow("ArrowDown", -1, 0)).toBe(-1);
  expect(nextRow("Tab", 2, 25)).toBe(-1);
});
