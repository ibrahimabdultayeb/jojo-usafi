import styles from "./ArrowSwap.module.css";

/** Put className="group" on the enclosing link or button. */
export function ArrowSwap({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
      className={`${styles.arrow} ${className}`} fill="none" stroke="currentColor"
      strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <g>
        <path d="M5 19 19 5M6 5h13v13" />
        <path transform="translate(-24 24)" d="M5 19 19 5M6 5h13v13" />
      </g>
    </svg>
  );
}
