import { z } from "zod";
import { parseTanzanianPhone } from "@/lib/domain/phone";
import type { CheckoutInput, CartLine } from "./checkout";

export const attemptKeySchema = z.string().uuid().transform(value => value.toLowerCase());

/** Versioned customer intent, not a quote. SQL hashes the canonical JSONB itself.
 * Do not send a browser-supplied fingerprint or mutable prices/availability.
 */
export function canonicalCheckoutIntent(lines: CartLine[], input: CheckoutInput) {
  const phone = parseTanzanianPhone(input.phone);
  if (!phone.ok) throw new Error(phone.reason);
  const quantities = new Map<string, number>();
  for (const line of z.array(z.object({
    sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{1,47}$/),
    quantity: z.number().int().min(1).max(999),
  })).min(1).max(100).parse(lines)) {
    quantities.set(line.sku, (quantities.get(line.sku) ?? 0) + line.quantity);
  }
  const items = [...quantities].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
    .map(([sku, quantity]) => ({ sku, quantity: z.number().max(999).parse(quantity) }));
  return {
    version: 1,
    items,
    customerName: input.fullName.trim(),
    phoneE164: phone.value.e164,
    email: input.email?.trim() ?? "",
    zoneSlug: input.zoneSlug.trim(),
    address: input.address.trim(),
    landmark: input.landmark?.trim() ?? "",
    instructions: input.instructions?.trim() ?? "",
    note: input.note?.trim() ?? "",
    paymentPreference: input.paymentPreference,
    locale: input.locale,
  };
}
export type CheckoutIntent = ReturnType<typeof canonicalCheckoutIntent>;
