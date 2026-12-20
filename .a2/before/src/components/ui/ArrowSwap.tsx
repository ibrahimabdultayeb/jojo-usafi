import styles from "./ArrowSwap.module.css";

/** Put className="group" on the enclosing link or button. */
export function ArrowSwap({ size = 18, className = "", horizontal = false }: {
  size?: number;
  className?: string;
  horizontal?: boolean;
}) {
  const path = horizontal ? "M3 12H21M14 5L21 12L14 19" : "M5 19 19 5M6 5h13v13";
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
      className={`${styles.arrow} ${className}`} fill="none" stroke="currentColor"
      strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <g data-horizontal={horizontal || undefined}>
        <path d={path} />
        <path transform={horizontal ? "translate(-24 0)" : "translate(-24 24)"} d={path} />
      </g>
    </svg>
  );
}
