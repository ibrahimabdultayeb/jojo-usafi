/** Preserve the formatted value, including the space used for copying amounts. */
export function PriceText({ value }: { value: string }) {
  if (!value.startsWith("TZS ")) return value;
  return <span className="purchase-price"><span>TZS</span>{value.slice(3)}</span>;
}
