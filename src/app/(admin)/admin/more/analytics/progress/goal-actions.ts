"use server";

import { revalidatePath } from "next/cache";
import { authorize } from "@/lib/admin/authorize";
import { goalSchema } from "@/lib/admin/goals-model";
import { getServerSupabase } from "@/lib/supabase/server";

export async function saveGoal(input: unknown) {
  const auth = await authorize("settings.manage");
  if (!auth.ok || auth.staff.role !== "owner") return "forbidden";
  const parsed = goalSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { metric, period, startsOn, target } = parsed.data;
  try {
    const db = await getServerSupabase();
    const { error } = await db.from("progress_goals").insert({ metric, period, starts_on: startsOn, target });
    if (error) return "failed";
  } catch {
    return "failed";
  }
  revalidatePath("/admin/more/analytics/progress");
  revalidatePath("/admin");
  return "saved";
}
