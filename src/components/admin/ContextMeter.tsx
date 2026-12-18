// Adapted from React Bits ContextMeter (see THIRD_PARTY_NOTICES.md).
// Each row measures its share of the full period, including unlisted SKUs.
export function ContextMeter({ share, label }: { share: number | null; label: string }) {
  const ticks = 48;
  const fraction = Math.max(0, Math.min(1, (share ?? 0) / 100));
  const percent = share == null ? "—" : share.toLocaleString("en-TZ", { maximumFractionDigits: 2 }) + "%";
  return <span className="flex items-center gap-2">
    <span className="sr-only">{label} </span>
    <span aria-hidden className="flex h-3 min-w-0 flex-1 gap-px">
      {Array.from({ length: ticks }, (_, i) => <span key={i}
        className="flex-1 rounded-sm motion-safe:transition-colors"
        style={{ background: i < Math.round(fraction * ticks) ? "var(--admin-blue)" : "var(--admin-edge)" }}/>)}
    </span>
    <span className="text-xs tabular-nums">{percent}</span>
  </span>;
}
