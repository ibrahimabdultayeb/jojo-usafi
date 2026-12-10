"use server";
import { revalidatePath } from "next/cache";
import { authorize } from "./authorize";
import { getServerSupabase } from "@/lib/supabase/server";
import { STAFF_NOTE_LIMIT } from "./staff-note";
import type { ActionResult } from "./actions";

export async function saveStaffNoteAction(orderId: string, note: string, previous: string | null): Promise<ActionResult> {
  const auth = await authorize("orders.advance");
  if (!auth.ok) return { ok: false, message: auth.message };
  if (typeof note !== "string" || note.length > STAFF_NOTE_LIMIT) {
    return { ok: false, message: `Keep the staff note to ${STAFF_NOTE_LIMIT} characters or fewer.` };
  }
  const trimmed = note.trim();
  const conflict = { ok: false as const, message: "The note changed or your access was refused. Reload to see the latest order before trying again." };
  if (previous === null && !trimmed) return { ok: true, message: "No staff note to clear." };
  const db = await getServerSupabase();
  // INSERT (never upsert) refuses concurrent adds; update/delete compare timestamps.
  const query = previous === null
    ? db.from("order_staff_notes").insert({ order_id: orderId, note: trimmed, updated_by: auth.staff.session.userId })
    : trimmed
      ? db.from("order_staff_notes").update({ note: trimmed, updated_by: auth.staff.session.userId }).eq("order_id", orderId).eq("updated_at", previous)
      : db.from("order_staff_notes").delete().eq("order_id", orderId).eq("updated_at", previous);
  const { data, error } = await query.select("order_id");
  if (error?.code === "23505") return conflict;
  if (error) return { ok: false, message: "The note could not be saved. Your account may no longer have permission. Refresh or ask the Owner." };
  if (!data?.length) return conflict;
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return { ok: true, message: "Staff note saved." };
}
