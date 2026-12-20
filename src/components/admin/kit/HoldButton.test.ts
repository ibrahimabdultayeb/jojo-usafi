import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHold, HOLD_MS } from "./hold";

describe("HoldButton", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("cancels a short press, including cancellation on blur or unmount", () => {
    const confirm = vi.fn();
    const phase = vi.fn();
    const hold = createHold(phase, confirm);
    hold.begin(7);
    vi.advanceTimersByTime(HOLD_MS - 1);
    hold.release(7);
    hold.keyDown(" ", false);
    hold.release();
    expect(vi.getTimerCount()).toBe(0);
    expect(phase).toHaveBeenLastCalledWith("idle");
    expect(confirm).not.toHaveBeenCalled();
  });

  it.each([" ", "Enter"])("confirms once on %j despite repeats and overlapping input", async key => {
    const confirm = vi.fn();
    const phase = vi.fn();
    const hold = createHold(phase, confirm);
    expect(hold.keyDown(key, false)).toBe(true);
    vi.advanceTimersByTime(800);
    hold.keyDown(key, true);
    hold.begin(42);
    hold.release(42);
    expect(confirm).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(400);
    expect(phase.mock.calls.flat()).toEqual(["holding", "pending", "confirmed"]);
    hold.keyDown(key, false);
    hold.begin(43);
    await vi.runAllTimersAsync();
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("ignores unrelated keys and won't restart on repeat after Escape", () => {
    const confirm = vi.fn();
    const hold = createHold(vi.fn(), confirm);
    expect(hold.keyDown("Tab", false)).toBe(false);
    hold.keyDown("Enter", false);
    hold.keyDown("Escape", false);
    hold.keyDown("Enter", true);
    vi.runAllTimers();
    expect(confirm).not.toHaveBeenCalled();
  });

  it("locks while pending and requires a new full hold after a failure", async () => {
    const pending = Promise.withResolvers<void>();
    const confirm = vi.fn().mockReturnValueOnce(pending.promise);
    const phase = vi.fn();
    const hold = createHold(phase, confirm);
    hold.begin(1);
    vi.advanceTimersByTime(HOLD_MS);
    expect(phase).toHaveBeenLastCalledWith("pending");
    expect(hold.begin(2)).toBe(false);
    pending.reject();
    await vi.advanceTimersByTimeAsync(0);
    expect(phase).toHaveBeenLastCalledWith("failed");
    hold.begin(3);
    await vi.advanceTimersByTimeAsync(HOLD_MS);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(phase).toHaveBeenLastCalledWith("confirmed");
  });
});
