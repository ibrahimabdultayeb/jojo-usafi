import { formatAmount } from "@/lib/format";
import { site } from "@/lib/site";
import styles from "./Price.module.css";

interface PriceProps {
  amount: number;
  size?: "regular" | "medium" | "large";
  stacked?: boolean;
}

/** Integer TZS. Keep a real space in copied text and accessible names. */
export function Price({ amount, size = "regular", stacked = false }: PriceProps) {
  return (
    <span className={styles.price} data-size={size} data-stacked={stacked || undefined}>
      <span className={styles.currency}>{site.currency} </span>
      <span>{formatAmount(amount)}</span>
    </span>
  );
}
