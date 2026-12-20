export type ReceiptAttempt = Readonly<{ key: string; uncertain: boolean }>;

// A key belongs to one open form, never to an invoice number or a product.
// Opening the same panel again must not defeat a pending retry.
export function receiptAttempt(current: ReceiptAttempt | null, event: "open" | "reset" | "uncertain"): ReceiptAttempt {
  if (event === "uncertain") {
    if (!current) throw new Error("No receipt in progress");
    return { ...current, uncertain: true };
  }
  if (event === "open" && current) return current;
  return { key: crypto.randomUUID(), uncertain: false };
}
