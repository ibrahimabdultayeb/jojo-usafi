import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import type { ProgressRow } from "./progress";
import { hoursSchema, speedModel } from "./order-speed";

// The rest of Settings stays usable if this migration is unavailable.
export async function getOpeningHours() {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.from("shop_settings").select("updated_at, opening_hours").eq("id", true).single();
    if (error || !data) return null;
    return { version: data.updated_at, hours: hoursSchema.parse(data.opening_hours) };
  } catch {
    return null;
  }
}

export async function getOrderSpeed(week: ProgressRow) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_order_speed", { p_week: week.start });
    if (error) return null;
    return speedModel(data, week.start, week.settings);
  } catch {
    return null;
  }
}
