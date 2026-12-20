import { expect, it } from "vitest";
import { canScrub, keySteps, scrubRange } from "./scrub";

it("clamps typed counts and drag steps to reachable bounds", () => {
  const range = scrubRange(1, 20, 2);
  expect(range.typed("-1", 7)).toBe(1);
  expect(range.typed("99", 7)).toBe(19);
  expect(range.typed("13", 7)).toBe(13);
  expect(range.typed("12", 7)).toBe(13);
  expect(range.move(3, 100)).toBe(19);
  expect(range.move(3, -100)).toBe(1);
});

it("does not turn a cleared or incomplete count into zero", () => {
  for (const draft of ["", " ", "-", "1e", "3x", "1e999"]) {
    expect(scrubRange().typed(draft, 7)).toBe(7);
  }
  expect(scrubRange().typed("0", 7)).toBe(0);
});

it("uses one step for arrows and ten steps with Shift", () => {
  const range = scrubRange(0, 100, 3);
  for (const [key, direction] of [["ArrowUp", 1], ["ArrowDown", -1]] as const) {
    expect(range.move(45, keySteps(key, false)!)).toBe(45 + 3 * direction);
    expect(range.move(45, keySteps(key, true)!)).toBe(45 + 30 * direction);
  }
  expect(keySteps("ArrowLeft", false)).toBeUndefined();
  expect(scrubRange(0, 0.3, 0.1).move(0.2, 1)).toBe(0.3);
});

it("never starts scrubbing on touch, unknown pointers or a secondary click", () => {
  expect(canScrub("mouse", 0)).toBe(true);
  expect(canScrub("pen", 0)).toBe(true);
  expect(canScrub("touch", 0)).toBe(false);
  expect(canScrub("", 0)).toBe(false);
  expect(canScrub("mouse", 2)).toBe(false);
});

it("moves an off-step count to the next valid quantity in the chosen direction", () => {
  const range = scrubRange(2, 20, 2);
  expect(range.move(3, 1)).toBe(4);
  expect(range.move(3, -1)).toBe(2);
  expect(range.move(3, 0)).toBe(3);
});
