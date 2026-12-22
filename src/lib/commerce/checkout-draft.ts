import { z } from "zod";
import type { AttemptStorage } from "./attempt-client";
import { checkoutFields, contactFields, deliveryFields, validateFields } from "./checkout-fields";
import { deliverySlots, withDeliveryTime } from "./delivery-time";

// This is editable form data only. No cart, submit token, prices or pending action.
export const DRAFT_KEY = "jojo-usafi.checkout-draft.v1";
const draftSchema = z.object({
  locale: z.enum(["en", "sw"]),
  details: z.object({
    fullName: z.string(), phone: z.string(), email: z.string(),
    address: z.string(), instructions: z.string(),
  }),
  zoneSlug: z.string(),
  time: z.string().refine(time => deliverySlots.includes(time)),
  paymentPreference: z.enum(["cash_on_delivery", "digital_on_delivery"]),
  remember: z.boolean(),
  errors: z.partialRecord(z.enum(checkoutFields), z.enum([...checkoutFields, "phoneRequired", "phoneDigits"])),
});
export type CheckoutDraft = z.infer<typeof draftSchema>;
export type CheckoutStep = 1 | 2 | 3;

export function readDraft(storage: AttemptStorage): CheckoutDraft | null {
  try {
    const raw = storage.getItem(DRAFT_KEY);
    return raw ? draftSchema.parse(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function historyStep(hash: string): CheckoutStep {
  return hash === "#step-3" ? 3 : hash === "#step-2" ? 2 : 1;
}

// Forward can point to Payment after the shopper went back and changed a field.
export function allowedStep(requested: CheckoutStep, draft: CheckoutDraft): CheckoutStep {
  if (requested === 1) return 1;
  const values = { ...draft.details, zoneSlug: draft.zoneSlug, instructions: withDeliveryTime(draft.details.instructions, draft.time) };
  const errors = { ...validateFields(values), ...draft.errors };
  if (contactFields.some(field => errors[field])) return 1;
  if (deliveryFields.some(field => errors[field])) return 2;
  return requested;
}
