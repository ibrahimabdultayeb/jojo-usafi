import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import type { Locale } from "@/lib/i18n";
import type { Role } from "./permissions";
import type { Forecast } from "./stock-forecast";
import { overviewAlerts } from "./alerts";

export async function getOverviewAlerts(role: Role, locale: Locale, now: Date, stock: Promise<Forecast | null>) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_alerts");
    if (error) return null;
    const forecast = data.some(row => row.kind === "running_out") ? await stock : null;
    return overviewAlerts(data, role, locale, now, forecast);
  } catch {
    return null;
  }
}
