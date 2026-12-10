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
  const db = await getServerSupabase();
  let query = db.from("orders").update({ staff_note: note.trim() || null }).eq("id", orderId);
  query = previous === null ? query.is("staff_note", null) : query.eq("staff_note", previous);
  const { data, error } = await query.select("id");
  if (error) return { ok: false, message: "The note could not be saved. Your account may no longer have permission. Refresh or ask the Owner." };
  if (!data?.length) return { ok: false, message: "The note changed or your access was refused. Reload to see the latest order before trying again." };
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
  return { ok: true, message: "Staff note saved." };
}
