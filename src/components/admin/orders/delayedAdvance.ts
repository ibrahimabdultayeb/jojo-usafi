export const undoMs = 5000;
export type Target = "preparing" | "out_for_delivery";

export function quickTarget(stage: string, allowed: boolean): Target | null {
  if (!allowed) return null;
  return stage === "confirmed" ? "preparing" : stage === "preparing" ? "out_for_delivery" : null;
}

// The kit owns the visible countdown (including its hover/focus pauses).
// Keep a deadline outside the row so filtering or paging cannot drop a click.
export function delayedAdvance(send: () => Promise<void>, failed: (retry: () => void) => void) {
  const deadline = performance.now() + undoMs;
  let phase: "pending" | "sending" | "failed" | "done" = "pending";
  const remaining = () => Math.max(1, deadline - performance.now());
  let timer = setTimeout(flush, undoMs);

  async function commit() {
    clearTimeout(timer);
    phase = "sending";
    try {
      await send();
      phase = "done";
    } catch {
      phase = "failed";
      failed(() => { if (phase === "failed") void commit(); });
    }
  }
  function flush() {
    if (phase === "pending") void commit();
  }
  function undo() {
    if (phase !== "pending") return false;
    clearTimeout(timer);
    phase = "done";
    return true;
  }
  function attach() {
    clearTimeout(timer);
    return () => {
      if (phase === "pending") timer = setTimeout(flush, remaining());
    };
  }
  return { flush, undo, attach, remaining };
}
