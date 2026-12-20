import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { delayedAdvance, quickTarget, undoMs } from "./delayedAdvance";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("only offers the two authorised steps", () => {
  expect(quickTarget("confirmed", true)).toBe("preparing");
  expect(quickTarget("preparing", true)).toBe("out_for_delivery");
  expect(quickTarget("confirmed", false)).toBeNull();
  for (const stage of ["new","awaiting_confirmation","delivery_failed","out_for_delivery","cancelled","completed"])
    expect(quickTarget(stage, true)).toBeNull();
});

it("undo wins even if the tab then hides", () => {
  const send = vi.fn();
  const action = delayedAdvance(send, vi.fn());
  vi.advanceTimersByTime(4999);
  expect(action.undo()).toBe(true);
  action.flush();
  vi.runAllTimers();
  expect(send).not.toHaveBeenCalled();
});

it("expiry commits once after five seconds even if filtering unmounted the button", () => {
  const send = vi.fn();
  const action = delayedAdvance(send, vi.fn());
  const detach = action.attach();
  vi.advanceTimersByTime(2800);
  detach();
  vi.advanceTimersByTime(2199);
  expect(send).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  action.flush();
  expect(send).toHaveBeenCalledTimes(1);
});

it("navigation flushes synchronously, once even with pagehide and cleanup", () => {
  const send = vi.fn();
  const action = delayedAdvance(send, vi.fn());
  const detach = action.attach();
  action.flush();
  expect(send).toHaveBeenCalledTimes(1);
  detach();
  action.flush();
  vi.advanceTimersByTime(undoMs);
  expect(action.undo()).toBe(false);
  expect(send).toHaveBeenCalledTimes(1);
});

it("offers retry on failure without automatically duplicating a request", async () => {
  const send = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(undefined);
  const failed = vi.fn();
  const action = delayedAdvance(send, failed);
  await vi.advanceTimersByTimeAsync(undoMs);
  action.flush();
  expect(failed).toHaveBeenCalledOnce();
  expect(send).toHaveBeenCalledOnce();
  const retry = failed.mock.calls[0][0];
  retry();
  retry();
  expect(send).toHaveBeenCalledTimes(2);
});
