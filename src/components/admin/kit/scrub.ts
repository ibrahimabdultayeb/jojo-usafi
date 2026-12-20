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
  const position = (n: number) => clean((n - min) / step);

  return {
    min, max: max === undefined ? undefined : at(last), step,
    typed(draft: string, previous: number) {
      const parsed = Number(draft);
      return draft.trim() && Number.isFinite(parsed) ? at(Math.round(position(parsed))) : previous;
    },
    move(from: number, steps: number) {
      // A step from 3 on a grid of 2, 4, 6 should land on 4 or 2.
      if (!steps) return from;
      const round = steps > 0 ? Math.floor : Math.ceil;
      return at(round(position(from)) + steps);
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
