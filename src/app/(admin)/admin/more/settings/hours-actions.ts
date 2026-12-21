"use server";

import { revalidatePath } from "next/cache";
import { authorize } from "@/lib/admin/authorize";
import { hoursSchema } from "@/lib/admin/order-speed";
import { getServerSupabase } from "@/lib/supabase/server";

export async function saveOpeningHours(input: unknown, version: string) {
  const auth = await authorize("settings.hours");
  if (!auth.ok) return { error: auth.message };
  const parsed = hoursSchema.safeParse(input);
  if (!parsed.success) return { invalid: true };
  const db = await getServerSupabase();
  const { data, error } = await db.rpc("jojo_set_opening_hours", {
    p_hours: parsed.data, p_version: version,
  });
  if (error || !data) return { conflict: error?.code === "40001" };
  revalidatePath("/admin/more/settings");
  revalidatePath("/admin/more/analytics/progress");
  revalidatePath("/admin");
  return { updatedAt: data };
}
