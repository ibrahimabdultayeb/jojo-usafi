"use server";

import { revalidatePath } from "next/cache";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { adminCopy } from "./locale";

export async function resolveIssue(id: string) {
  const auth = await authorize("orders.view");
  if (!auth.ok) return auth.message;
  const t = (await adminCopy()).admin.issues;
  const db = await getServerSupabase();
  const { data, error } = await db.from("order_issues").update({ status: "resolved" })
    .eq("id", id).eq("status", "open").select("order_id").maybeSingle();
  if (error) return t.failed;
  if (!data) return t.gone;
  revalidatePath("/admin", "layout");
  revalidatePath("/admin/orders/" + data.order_id);
  return null;
}
