import type { OverviewRange } from "@/lib/admin/dashboard-range";

export type DateSpan = Pick<OverviewRange, "start" | "end">;
export type Handle = "start" | "end" | "move";
// Half-open boundaries let adjacent handles enclose exactly one day.
export type Bounds = readonly [start: number, finish: number];

export function boundsFor(dates: string[], value: DateSpan): Bounds | null {
  const start = dates.indexOf(value.start);
  const finish = dates.indexOf(value.end) + 1;
  return start >= 0 && finish > start ? [start, finish] : null;
}

export function toDates(dates: string[], [start, finish]: Bounds): DateSpan {
  return { start: dates[start], end: dates[finish - 1] };
}

export function shiftDays([start, finish]: Bounds, part: Handle, delta: number, total: number): Bounds {
  // Half-day ties must snap the same distance in either direction.
  const days = Math.sign(delta) * Math.round(Math.abs(delta));
  if (part === "start") return [Math.max(0, Math.min(start + days, finish - 1)), finish];
  if (part === "end") return [start, Math.min(total, Math.max(finish + days, start + 1))];
  const offset = Math.max(-start, Math.min(total - finish, days));
  return [start + offset, finish + offset];
}

export function keyDays(key: string, shift: boolean, total: number) {
  const step = shift ? 7 : 1;
  switch (key) {
    case "ArrowDown": case "ArrowLeft": return -step;
    case "ArrowUp": case "ArrowRight": return step;
    case "Home": return -total;
    case "End": return total;
    default: return null;
  }
}

export function snapDay(fraction: number, count: number, points = false) {
  const index = points ? Math.round(fraction * (count - 1)) : Math.floor(fraction * count);
  return Math.max(0, Math.min(count - 1, index));
}

export function tickIndices(count: number, max: number) {
  const length = Math.min(count, Math.max(1, max));
  return Array.from({ length }, (_, i) => Math.round(i * (count - 1) / Math.max(1, length - 1)));
}
