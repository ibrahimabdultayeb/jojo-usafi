import type { ReactNode } from "react";
import LatticeLoader from "./LatticeLoader";

/** All progress uses the same 3x3 Lattice orbit, at three fixed sizes. */
export function InlineLoader({ size = "small", className = "" }: {
  size?: "small" | "medium" | "large"; className?: string;
}) {
  const cell = { small: 4, medium: 5, large: 9 }[size];
  return <span aria-hidden="true" className={`action-spinner ${className}`}>
    <LatticeLoader decorative showTimer={false} grid={3} pattern="orbit" shape="square" cellSize={cell} gap={size === "large" ? 4 : 2} />
  </span>;
}

/** Label stays in layout and in the accessible name while progress overlays it. */
export function PendingContent({ pending, children, spread = false }: { pending: boolean; children: ReactNode; spread?: boolean }) {
  return <span className="pending-content" data-pending={pending || undefined}>
    <span className="pending-content-label" style={spread ? { width: "100%", justifyContent: "space-between" } : undefined}>{children}</span>
    {pending && <span className="pending-content-indicator"><InlineLoader /></span>}
  </span>;
}

export function SectionLoader({ label, className = "" }: { label: string; className?: string }) {
  return <div role="status" aria-live="polite" aria-busy="true" className={`section-loader ${className}`}>
    <InlineLoader size="large" />
    <span className="section-loader-label">{label}</span>
  </div>;
}
