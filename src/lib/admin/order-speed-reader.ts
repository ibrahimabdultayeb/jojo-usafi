import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import type { ProgressRow } from "./progress";
import { speedModel } from "./order-speed";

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
