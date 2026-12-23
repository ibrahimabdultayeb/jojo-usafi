import type { CSSProperties, ReactNode } from "react";
import "./LatticeLoader.css";
import { latticeStepMs, orbitCells, orbitSteps } from "./lattice-orbit";

const orbit = <span className="lattice-loader__layer lattice-loader__run">
  {orbitCells.map((unit, index) => <span key={index} className="lattice-loader__cell"
    data-hole={unit === null ? "" : undefined}
    style={unit === null ? undefined : { animationDelay: unit * latticeStepMs + "ms" }} />)}
</span>;

/** All progress uses the same 3x3 Lattice orbit, at three fixed sizes. */
export function InlineLoader({ size = "small", className = "" }: {
  size?: "small" | "medium" | "large"; className?: string;
}) {
  const cell = { small: 4, medium: 5, large: 9 }[size];
  return <span aria-hidden="true" className={`action-spinner ${className}`}>
    <span className="lattice-loader" data-shape="square" data-status="working"
      style={{ "--ll-cell": cell + "px", "--ll-gap": size === "large" ? "4px" : "2px",
        "--ll-cycle": orbitSteps * latticeStepMs + "ms" } as CSSProperties}>
      <span className="lattice-loader__grid">{orbit}</span>
    </span>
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
