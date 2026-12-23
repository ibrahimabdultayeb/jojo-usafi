import { parseTanzanianPhone } from "@/lib/domain/phone";

/**
 * Track Order's own checks, field by field, so each problem shows under its field in the page's
 * language with focus on the first one (as the report form and checkout), instead of the browser's
 * pop-up in the browser's language. The SAME rules as `trackOrderAction`: both fields filled in,
 * and the phone a Tanzanian number. The server still checks again; a wrong-but-valid phone is
 * answered by the server exactly like an unknown order (privacy).
 */
export const TRACK_FIELDS = ["orderNumber", "phone"] as const;
export type TrackField = (typeof TRACK_FIELDS)[number];
/** "required": nothing entered. "phone": not a Tanzanian mobile number. */
export type TrackErrors = Partial<Record<TrackField, "required" | "phone">>;

export function trackFieldErrors(values: { orderNumber: string; phone: string }): TrackErrors {
  const errors: TrackErrors = {};
  if (!values.orderNumber.trim()) errors.orderNumber = "required";
  if (!values.phone.trim()) errors.phone = "required";
  else if (!parseTanzanianPhone(values.phone.trim()).ok) errors.phone = "phone";
  return errors;
}

export function firstTrackField(errors: TrackErrors): TrackField | null {
  return TRACK_FIELDS.find(field => errors[field]) ?? null;
}
