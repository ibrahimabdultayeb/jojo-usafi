"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorize } from "@/lib/admin/authorize";
import { getServerSupabase } from "@/lib/supabase/server";

const days = z.int().min(0).max(32767);
const settings = z.union([
  z.strictObject({ lead: days, cover: days.min(1) }),
  z.strictObject({ supplier: z.uuid(), lead: days.nullable() }),
]);

export async function saveForecast(input: unknown) {
  const auth = await authorize("products.editStock");
  if (!auth.ok) return { error: auth.message };
  const parsed = settings.safeParse(input);
  if (!parsed.success) return { error: true };
  const value = parsed.data;
  try {
    const db = await getServerSupabase();
    const args = "supplier" in value
      ? { p_supplier: value.supplier, p_lead: value.lead ?? undefined }
      : { p_lead: value.lead, p_cover: value.cover };
    const { error } = await db.rpc("jojo_set_stock_forecast", args);
    if (error) return { error: true };
  } catch {
    return { error: true };
  }
  revalidatePath("/admin/more/analytics/reorder");
  return { error: false };
}
