import LatticeLoader from "./LatticeLoader";

/** The action's localized visible label supplies its accessible status. */
export function Spinner({ className = "", size = "small" }: { className?: string; size?: "small" | "medium" }) {
  return <span aria-hidden="true" className={`action-spinner ${className}`}>
    <LatticeLoader decorative showTimer={false} cellSize={size === "medium" ? 5 : 4} gap={size === "medium" ? 2 : 1.5} shape="square" pattern="orbit" />
  </span>;
}
