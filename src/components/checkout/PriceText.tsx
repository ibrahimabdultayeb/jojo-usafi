/** Preserve the formatted value, including the space used for copying amounts. */
export function PriceText({ value }: { value: string }) {
  if (!value.startsWith("TZS ")) return value;
  return (
    <>
      <span className="max-lg:hidden">{value}</span>
      <span className="purchase-price lg:hidden"><span>TZS</span>{value.slice(3)}</span>
    </>
  );
}
