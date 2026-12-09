import { z } from "zod";
/** Node-script projection of canonicalCheckoutIntent; QA inputs use E.164.
 * Offline parity tests bind this to the authoritative TS implementation.
 */
export function fixtureCheckoutIntent(values, marker) {
  const quantities = new Map();
  for (const item of z.array(z.object({
    sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{1,47}$/),
    quantity: z.number().int().min(1).max(999),
  })).min(1).max(100).parse(values.p_items)) {
    quantities.set(item.sku, (quantities.get(item.sku) ?? 0) + item.quantity);
  }
  const text = value => z.string().parse(value).trim();
  return {
    version: 1,
    items: [...quantities].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([sku, quantity]) => ({ sku, quantity: z.number().max(999).parse(quantity) })),
    customerName: text(values.p_customer_name),
    phoneE164: z.string().regex(/^\+255[67][0-9]{8}$/).parse(values.p_customer_phone_e164),
    email: text(values.p_customer_email ?? ""),
    zoneSlug: text(values.p_zone_slug),
    address: text(values.p_delivery_address),
    landmark: text(values.p_delivery_landmark ?? ""),
    instructions: text(values.p_delivery_instructions ?? ""),
    note: marker,
    paymentPreference: z.enum(["cash_on_delivery", "digital_on_delivery"]).parse(values.p_payment_preference),
    locale: z.enum(["en", "sw"]).parse(values.p_locale ?? "en"),
  };
}
// Exact response contract from src/lib/commerce/attempt-rpc.ts.
export const fixturePlacedOrderSchema = z.object({
  order_id: z.string().uuid(), order_number: z.string().min(1), state: z.string(),
  subtotal_tzs: z.number().int().nonnegative(), delivery_fee_tzs: z.number().int().nonnegative(),
  total_tzs: z.number().int().nonnegative(), placed_at: z.string(),
  zone_name: z.string(), address: z.string(),
  payment_preference: z.enum(["cash_on_delivery", "digital_on_delivery"]),
  replayed: z.boolean(),
  items: z.array(z.object({
    sku: z.string(), name: z.string(), packSize: z.string().nullable(),
    quantity: z.number().int().positive(), lineTotal: z.number().int().nonnegative(),
  })).min(1),
});
