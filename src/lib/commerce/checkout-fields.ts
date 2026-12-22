import { z } from "zod";
import { parseTanzanianPhone } from "@/lib/domain/phone";

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Please give us a name for the delivery.").max(120),
  phone: z.string().trim().min(1, "We need a phone number for the rider."),
  email: z.string().trim().max(160).email("Enter a valid email address, or leave it empty.").optional().or(z.literal("")),
  zoneSlug: z.string().trim().min(1, "Choose where we are delivering to."),
  address: z.string().trim().min(4, "Please tell the rider where to bring it.").max(400),
  landmark: z.string().trim().max(200).optional().or(z.literal("")),
  instructions: z.string().trim().max(400).optional().or(z.literal("")),
  note: z.string().trim().max(400).optional().or(z.literal("")),
  paymentPreference: z.enum(["cash_on_delivery", "digital_on_delivery"]),
  locale: z.enum(["en", "sw"]).default("en"),
});

export const contactFields = ["fullName", "phone", "email"] as const;
export const deliveryFields = ["zoneSlug", "address", "instructions"] as const;
export const checkoutFields = [...contactFields, ...deliveryFields] as const;
export type CheckoutField = (typeof checkoutFields)[number];
export type FieldErrors = Partial<Record<CheckoutField, CheckoutField | "phoneRequired" | "phoneDigits">>;

export function phoneIssue(reason: string) {
  if (reason === "Enter a phone number.") return "phoneRequired";
  if (reason === "A phone number can only contain digits.") return "phoneDigits";
  return "phone";
}

export function fieldIssues(issues: readonly { path: readonly PropertyKey[] }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of checkoutFields) {
    if (issues.some(issue => issue.path[0] === field)) {
      errors[field] = field === "phone" ? "phoneRequired" : field;
    }
  }
  return errors;
}

// Validate just the open step without loading the server-only pricing module.
export function validateFields(values: Record<CheckoutField, string>, fields: readonly CheckoutField[] = checkoutFields): FieldErrors {
  const errors: FieldErrors = {};
  for (const field of fields) {
    const result = checkoutSchema.shape[field].safeParse(values[field]);
    if (!result.success) errors[field] = field === "phone" ? "phoneRequired" : field;
    else if (field === "phone") {
      const phone = parseTanzanianPhone(result.data);
      if (!phone.ok) errors.phone = phoneIssue(phone.reason);
    }
  }
  return errors;
}
