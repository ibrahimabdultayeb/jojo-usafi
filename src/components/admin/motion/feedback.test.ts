import { expect, it } from "vitest";
import { shouldDismissSheet, enqueue, interpolateCount, toastLimit, shouldAnimateLayout } from "./feedback";
import { ADMIN_DURATION_MS } from "./tokens";

it("clamps both ends, eases out and can reverse from an intermediate value", () => {
  const duration = ADMIN_DURATION_MS.count;
  expect(interpolateCount(5, 25, -1)).toBe(5);
  const midpoint = interpolateCount(5, 25, duration / 2);
  expect(midpoint).toBeGreaterThan(15);
  expect(midpoint).toBeLessThan(25);
  expect(interpolateCount(midpoint, -5, 0)).toBe(midpoint);
  expect(interpolateCount(midpoint, -5, duration)).toBe(-5);
  expect(interpolateCount(5, 25, duration + 1)).toBe(25);
});

it("caps visible messages at three and never evicts errors", () => {
  const item = (id: number, error = false) => ({ id, error, message: "Test" });
  const first = [item(1, true), item(2), item(3)];
  expect(enqueue(first, item(4))).toEqual([first[0], first[2], item(4)]);
  const errors = [item(1, true), item(2, true), item(3, true)];
  expect(enqueue(errors, item(4))).toEqual(errors);
  const queued = enqueue(errors, item(4, true));
  expect(queued.slice(0, toastLimit)).toEqual(errors);
  expect(queued.slice(1, 1 + toastLimit)).toContainEqual(item(4, true));
});

it("skips layout above 60 rows or when motion is reduced", () => {
  expect(shouldAnimateLayout(60, false)).toBe(true);
  expect(shouldAnimateLayout(61, false)).toBe(false);
  expect(shouldAnimateLayout(1, true)).toBe(false);
});

it("requires a downward swipe strictly over the speed or distance threshold", () => {
  expect(shouldDismissSheet(30, 60, 100)).toBe(false);
  expect(shouldDismissSheet(31, 500, 100)).toBe(true);
  expect(shouldDismissSheet(10, 19, 100)).toBe(true);
  expect(shouldDismissSheet(-50, 20, 100)).toBe(false);
});
