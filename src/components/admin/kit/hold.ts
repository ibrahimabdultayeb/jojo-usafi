export const HOLD_MS = 1200;
export type HoldPhase = "idle" | "holding" | "pending" | "confirmed" | "failed";
type Input = number | " " | "Enter";

// One gesture owns the deadline. Lock before invoking user code, even if it
// resolves synchronously. Only a rejected operation permits a fresh attempt.
export function createHold(change: (phase: HoldPhase) => void, confirm: () => void | Promise<void>) {
  let owner: Input | null = null;
  let locked = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function begin(input: Input) {
    if (owner !== null || locked) return false;
    owner = input;
    change("holding");
    timer = setTimeout(async () => {
      owner = null;
      locked = true;
      change("pending");
      try {
        await confirm();
        change("confirmed");
      } catch {
        locked = false;
        change("failed");
      }
    }, HOLD_MS);
    return true;
  }

  function release(input?: Input) {
    if (owner === null || (input !== undefined && input !== owner)) return;
    clearTimeout(timer);
    owner = null;
    change("idle");
  }

  function keyDown(key: string, repeat: boolean) {
    if (key === "Escape" && owner !== null) {
      release();
      return true;
    }
    if (key !== " " && key !== "Enter") return false;
    if (!repeat) begin(key);
    return true;
  }

  return { begin, release, keyDown };
}
