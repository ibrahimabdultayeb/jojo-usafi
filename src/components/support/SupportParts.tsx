import { formatAmount } from "@/lib/format";
import { site } from "@/lib/site";

/**
 * Shared pieces of the redesigned Track Order and Contact pages (phones and tablets).
 * Styles: src/views/support-pages.css.
 */

/**
 * "TZS" at 12 px before the amount at 800 — the redesign's price rule — on phones and tablets.
 * Reads "TZS 34,000". On laptops it is plain text, the same as `formatPrice` printed before.
 */
export function Price({ amount, large = false }: { amount: number; large?: boolean }) {
  return (
    <span className={`sp-price${large ? " sp-price-l" : ""}`}>
      <span className="sp-cur">{site.currency}</span> {formatAmount(amount)}
    </span>
  );
}

/** The warning mark before an error message (the shared icon set has none). */
export function AlertIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false" className={className}>
      <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0" />
      <path d="M12 8v4" />
      <path d="M12 16h.01" />
    </svg>
  );
}
