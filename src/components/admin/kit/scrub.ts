/** React Bits Scrub Field, with a fixed starting point for each drag. */
export function scrubRange(min = 0, max?: number, step = 1) {
  if (!Number.isFinite(min) || !Number.isFinite(step) || step <= 0 ||
      (max !== undefined && (!Number.isFinite(max) || max < min))) {
    throw new RangeError("Invalid ScrubField range");
  }

  // Keep native step validity even when max isn't on the grid starting at min.
  const clean = (n: number) => Number.isInteger(n) ? n : Number(n.toPrecision(15));
  const last = max === undefined ? Infinity : Math.floor(clean((max - min) / step));
  const at = (index: number) => clean(min + Math.max(0, Math.min(last, index)) * step);
  const indexOf = (n: number) => Math.round(clean((n - min) / step));
  const clamp = (n: number) => at(indexOf(n));

  return {
    min, max: max === undefined ? undefined : at(last), step, clamp,
    typed(draft: string, previous: number) {
      const parsed = Number(draft);
      return draft.trim() && Number.isFinite(parsed) ? clamp(parsed) : previous;
    },
    move(from: number, steps: number) {
      return at(indexOf(from) + steps);
    },
  };
}

export function keySteps(key: string, shift: boolean) {
  if (key === "ArrowUp") return shift ? 10 : 1;
  if (key === "ArrowDown") return shift ? -10 : -1;
  if (key === "PageUp") return 10;
  if (key === "PageDown") return -10;
}

export function canScrub(pointerType: string, button: number) {
  return (pointerType === "mouse" || pointerType === "pen") && button === 0;
}
