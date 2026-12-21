import { ribbonScale } from "../overview/ribbon";
import { deltaPercent } from "@/lib/admin/dashboard-metrics";
import type { TrendSeries } from "@/lib/admin/dashboard-trend";

export function chartScale(current: TrendSeries["values"], previous?: TrendSeries["values"]) {
  const scale = ribbonScale(current, previous);
  const y = (value: number, height: number) => scale.position(value) * height / 100;
  return { ticks: scale.ticks, y };
}

export function dayChange(value: number | null, previous: number | null) {
  if (value === null || previous === null) return null;
  return { amount: value - previous, percent: deltaPercent(value, previous) };
}

export function barLayout(width: number, count: number, paired: boolean) {
  const slot = width / count;
  const size = Math.min(49, slot * (paired ? .32 : .56));
  const offset = paired ? (size + Math.min(5, slot * .11)) / 2 : 0;
  const center = (index: number) => slot * (index + .5);
  return { slot, size, center, x: (index: number, prior: boolean) => center(index) + (prior ? offset : -offset) };
}

// Keep a constant command sequence through negative, flat and positive shapes.
// The first two vertices always stay on the moving zero line.
export function column(x: number, size: number, base: number, end: number) {
  const left = x - size / 2, right = x + size / 2;
  const r = Math.min(3, size * .16, Math.abs(end - base) / 2);
  const corner = end + Math.sign(base - end) * r;
  return `M${left} ${base} L${right} ${base} L${right} ${corner} Q${right} ${end} ${right - r} ${end} ` +
    `L${left + r} ${end} Q${left} ${end} ${left} ${corner} Z`;
}

export function miniPoints(values: TrendSeries["values"], scale: ReturnType<typeof chartScale>) {
  const y = (n: number) => 7 + scale.y(n, 40);
  const { center } = barLayout(100, values.length, false);
  const points = values.map((value, i) => ({
    x: center(i) + "%",
    y: y(value ?? 0), value,
  }));
  const edges = points.flatMap((point, i) => {
    const last = points[i - 1];
    return point.value === null || last?.value == null ? [] : [{ i, last, point }];
  });
  return { points, edges, zero: y(0) };
}
