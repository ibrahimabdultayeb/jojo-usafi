import { z } from "zod";
import { confirmationSchema, type AttemptStorage } from "./attempt-client";

export const RECEIPT_KEY = "jojo-usafi.receipt.v1";
export const LAST_ORDER_KEY = "jojo-usafi.last-order.v1";

const receiptSchema = z.object({
  order: confirmationSchema,
  name: z.string(),
  phone: z.string().min(1),
});
export type Receipt = z.infer<typeof receiptSchema>;

const lookupSchema = z.object({ order: z.string().min(1), phone: z.string().min(1) });

export function readReceipt(storage: AttemptStorage): Receipt | null {
  try {
    const value = storage.getItem(RECEIPT_KEY);
    return value ? receiptSchema.parse(JSON.parse(value)) : null;
  } catch {
    return null;
  }
}

export function saveReceipt(storage: AttemptStorage, receipt: Receipt) {
  const data = receiptSchema.parse(receipt);
  storage.setItem(RECEIPT_KEY, JSON.stringify(data));
  storage.setItem(LAST_ORDER_KEY, JSON.stringify({ order: data.order.orderNumber, phone: data.phone }));
}

// The query string alone is never enough to look up an order. Submit both
// factors to the existing server action only for a matching tab receipt.
export function trackFromTab(storage: AttemptStorage, query: string) {
  const receipt = readReceipt(storage);
  if (query && receipt?.order.orderNumber === query) {
    return { order: query, phone: receipt.phone, autoCheck: true };
  }
  const value = storage.getItem(LAST_ORDER_KEY);
  const saved = value && lookupSchema.safeParse(JSON.parse(value));
  return saved && saved.success && (!query || saved.data.order === query)
    ? { ...saved.data, autoCheck: false } : null;
}
