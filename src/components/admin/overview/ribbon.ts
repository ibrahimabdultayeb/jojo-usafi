// Shared geometry from the React Bits ActivityRibbon port (THIRD_PARTY_NOTICES.md).
type Sample = number | null;

// Monotone cubic segments keep peaks honest. Break the path at missing costs
// and keep losses below zero instead of clamping negative profit to zero.
export function trace(values: Sample[], bounds?: { top: number; bottom: number }) {
  const known = values.filter((v): v is number => v !== null);
  const top = bounds?.top ?? Math.max(0, ...known);
  const bottom = bounds?.bottom ?? Math.min(0, ...known);
  const scale = (v: number) => 100 - (v - bottom) / (top - bottom || 1) * 100;
  const y = values.map(v => v === null ? null : scale(v));
  const step = 1000 / Math.max(1, y.length - 1);
  const tangent = y.map((v, i) => {
    const prev = y[i - 1], next = y[i + 1];
    if (v == null) return 0;
    if (prev == null) return next == null ? 0 : next - v;
    if (next == null) return v - prev;
    const left = v - prev, right = next - v;
    return left * right > 0 ? (2 * left * right) / (left + right) : 0;
  });
  let stroke = "", area = "", start = 0;
  const zero = scale(0);
  y.forEach((v, i) => {
    if (v === null) return;
    const prev = y[i - 1];
    const x = i * step;
    if (prev == null) start = x;
    const segment = prev == null ? `M${x} ${v}` :
      `C${(i - 2 / 3) * step} ${prev + tangent[i - 1] / 3} ${(i - 1 / 3) * step} ${v - tangent[i] / 3} ${x} ${v}`;
    stroke += segment;
    area += segment;
    if (y[i + 1] == null) {
      if (start === x) stroke += y.length === 1 ? "H1000" : "h1";
      area += `V${zero}H${start}Z`;
    }
  });
  return { stroke, area, zero, y };
}

// Use one scale for the current bars, previous line, grid and zero baseline.
export function ribbonScale(current: Sample[], previous?: Sample[]) {
  const values = [...current, ...(previous ?? [])].filter((n): n is number => n !== null);
  const high = Math.max(0, ...values);
  const low = Math.min(0, ...values);
  const rough = Math.max(1, (high - low) / 4);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * magnitude >= rough && Number.isInteger(n * magnitude)) ?? 10) * magnitude;
  const bottom = Math.floor(low / step) * step;
  const top = high === low ? 4 : Math.ceil(high / step) * step;
  const ticks: number[] = [];
  for (let tick = top; tick >= bottom; tick -= step) ticks.push(tick);
  const position = (n: number) => (top - n) / (top - bottom) * 100;
  return { top, bottom, ticks, position };
}
