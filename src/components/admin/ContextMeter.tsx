import css from "./overview/operations.module.css";
import { Figure } from "./overview/Figures";
// Adapted from React Bits ContextMeter (see THIRD_PARTY_NOTICES.md).
// Each row measures its share of the full period, including unlisted SKUs.
export function ContextMeter({ share, label }: { share: number | null; label: string }) {
  const ticks = 24;
  const fraction = Math.max(0, Math.min(1, (share ?? 0) / 100));
  const filled = fraction > 0 ? Math.max(1, Math.round(fraction * ticks)) : 0;
  const percent = share == null ? "—" : <Figure kind="share" value={share}/>;
  return <span className="flex items-center gap-2">
    <span className="sr-only">{label} </span>
    <span aria-hidden className="flex h-3 min-w-0 flex-1 gap-px">
      {Array.from({ length: ticks }, (_, i) => <span key={i + ":" + (i < filled)}
        className={"flex-1 rounded-sm " + css.tick}
        style={{ background: i < filled ? "var(--admin-blue)" : "var(--admin-edge)" }}/>)}

    </span>
    <span className="text-xs tabular-nums">{percent}</span>
  </span>;
}
