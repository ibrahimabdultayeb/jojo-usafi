"use server";

import { parseTanzanianPhone } from "@/lib/domain/phone";
import { getPublicSupabase } from "@/lib/supabase/public";

export async function reportIssue(form: FormData) {
  const order = String(form.get("orderNumber") ?? "").trim().toUpperCase();
  const phone = parseTanzanianPhone(form.get("phone"));
  const kind = form.get("kind");
  const message = String(form.get("message") ?? "").trim();
  if (!phone.ok) return "phone";
  if (!order || order.length > 64 || !message || message.length > 1000 ||
    (kind !== "damaged" && kind !== "wrong_item" && kind !== "missing_item" && kind !== "other")) return "invalid";
  try {
    const { data, error } = await getPublicSupabase().rpc("jojo_report_order_issue", {
      p_order_number: order, p_phone: phone.value.e164, p_kind: kind, p_message: message,
    });
    return !error && data === true ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
