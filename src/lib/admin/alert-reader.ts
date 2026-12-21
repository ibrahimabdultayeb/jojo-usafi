import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n";
import type { Role } from "./permissions";
import { overviewAlerts } from "./alerts";

export async function getOverviewAlerts(role: Role, locale: Locale, now: Date) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_alerts");
    return error ? null : overviewAlerts(data, role, locale, now);
  } catch {
    return null;
  }
}
