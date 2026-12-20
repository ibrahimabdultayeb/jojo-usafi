import { describe, expect, it, vi } from "vitest";
import { enqueue, feedbackCopy, toastTone, type Toast } from "../motion/feedback";
import { createCountdown } from "./countdown";
import { swipeOffset, toastControls } from "./swipe";

const start = { pointerId: 1, clientX: 0, clientY: 0, timeStamp: 0 };
const item: Toast = { id: 7, message: "Saved" };

describe("SwipeToast", () => {
  it("accepts downward and sideways swipes including a short flick", () => {
    for (const [clientX, clientY, timeStamp] of [[0, 60, 400], [50, 0, 200], [-50, 0, 200], [1, 22, 40]]) {
      expect(swipeOffset(start, { ...start, clientX, clientY, timeStamp }).dismiss).toBe(true);
    }
  });

  it("rejects jitter, upward movement, short slow drags and another finger", () => {
    for (const point of [{ clientX: 8 }, { clientY: -80 }, { clientY: 42, timeStamp: 300 }, { pointerId: 2, clientX: 80 }]) {
      expect(swipeOffset(start, { ...start, ...point }).dismiss).toBe(false);
    }
  });

  it("swipe and X share a single close path that never invokes the action", () => {
    const dismiss = vi.fn(), undo = vi.fn();
    const clock = createCountdown(4000, vi.fn());
    const controls = toastControls({ ...item, undo }, feedbackCopy.en, dismiss, clock.finish);
    if (swipeOffset(start, { ...start, clientY: 60 }).dismiss) controls.dismissOnly();
    controls.dismissOnly();
    controls.actions[0].run();
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(item.id);
    expect(undo).not.toHaveBeenCalled();
  });

  it("dismisses before the action and ignores further clicks during exit", () => {
    const log: string[] = [];
    const clock = createCountdown(4000, vi.fn());
    const action = { label: "View", onClick: () => log.push("view") };
    const { actions } = toastControls({ ...item, action }, feedbackCopy.en, () => log.push("close"), clock.finish);
    expect(actions[0].label).toBe("View");
    actions[0].run();
    actions[0].run();
    expect(log).toEqual(["close", "view"]);
  });

  it.each(["undo", "retry"] as const)("retains localized %s", key => {
    const run = vi.fn();
    const { actions } = toastControls({ ...item, [key]: run }, feedbackCopy.sw, vi.fn(), createCountdown(0, vi.fn()).finish);
    expect(actions[0].label).toBe(feedbackCopy.sw[key]);
    actions[0].run();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("keeps both kinds of errors and evicts an info toast first", () => {
    const legacy = { ...item, error: true, tone: "info" as const };
    const error = { ...item, tone: "error" as const, id: 8 };
    const info = { ...item, tone: "info" as const, id: 9 };
    const next = { ...item, id: 10 };
    expect(toastTone(legacy)).toBe("error");
    expect(toastTone(next)).toBe("success");
    expect(enqueue([legacy, error, info], next)).toEqual([legacy, error, next]);
    const queue = [legacy, error, { ...error, id: 11 }];
    expect(enqueue(queue, next)).toEqual(queue);
  });
});
