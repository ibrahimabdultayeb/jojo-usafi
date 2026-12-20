// Use elapsed time, not the number of delivered ticks. Sleeping between whole
// seconds also lets toasts with no spoken countdown use a single timeout.
export function createCountdown(duration: number, expire: () => void, tick?: (seconds: number) => void) {
  let remaining = duration;
  let deadline: number | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let settled = false;

  function finish(action: () => void) {
    if (settled) return;
    settled = true;
    clearTimeout(timeout);
    deadline = undefined;
    action();
  }

  function schedule() {
    if (deadline === undefined || settled) return;
    const left = deadline - performance.now();
    if (left <= 0) return finish(expire);
    const seconds = Math.ceil(left / 1000);
    tick?.(seconds);
    timeout = setTimeout(schedule, tick ? left - (seconds - 1) * 1000 : left);
  }

  function resume() {
    if (settled || deadline !== undefined) return;
    deadline = performance.now() + remaining;
    schedule();
  }

  function pause() {
    if (deadline === undefined) return;
    remaining = Math.max(0, deadline - performance.now());
    deadline = undefined;
    clearTimeout(timeout);
  }

  return { resume, pause, finish };
}
