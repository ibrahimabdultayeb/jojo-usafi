import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCountdown } from "./countdown";

describe("FuseButton", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it("pauses with sub-second precision and resumes from the remaining time", () => {
    const expire = vi.fn();
    const tick = vi.fn();
    const fuse = createCountdown(5000, expire, tick);
    fuse.resume();
    vi.advanceTimersByTime(1250);
    fuse.pause();
    fuse.pause();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(9000);
    expect(tick.mock.calls.flat()).toEqual([5, 4]);
    fuse.resume();
    vi.advanceTimersByTime(3749);
    expect(expire).not.toHaveBeenCalled();
    expect(tick).toHaveBeenLastCalledWith(1);
    vi.advanceTimersByTime(1);
    expect(expire).toHaveBeenCalledTimes(1);
  });

  it("expires exactly once, with whole seconds for a partial initial second", () => {
    const expire = vi.fn(), undo = vi.fn(), tick = vi.fn();
    const fuse = createCountdown(2450, expire, tick);
    fuse.resume();
    fuse.resume();
    vi.advanceTimersByTime(2450);
    fuse.finish(undo);
    fuse.resume();
    vi.runAllTimers();
    expect(tick.mock.calls.flat()).toEqual([3, 2, 1]);
    expect(expire).toHaveBeenCalledTimes(1);
    expect(undo).not.toHaveBeenCalled();
  });

  it.each([true, false])("undo wins only once, even while paused (%s)", paused => {
    const expire = vi.fn(), undo = vi.fn();
    const fuse = createCountdown(5000, expire);
    fuse.resume();
    vi.advanceTimersByTime(4999);
    if (paused) fuse.pause();
    fuse.finish(undo);
    fuse.finish(undo);
    fuse.resume();
    expect(vi.getTimerCount()).toBe(0);
    vi.advanceTimersByTime(5000);
    expect(undo).toHaveBeenCalledTimes(1);
    expect(expire).not.toHaveBeenCalled();
  });
});
