import "server-only";
import type { getServiceRoleSupabase } from "@/lib/supabase/admin";
import type { StockPolicy } from "./breakdown";

// The movement ledger calls its note fields reason and reference (see demo-data/seed.mjs).
// Fetch only a matching ID. A failed lookup must never be interpreted as an empty ledger.
export async function stockPolicy(db: ReturnType<typeof getServiceRoleSupabase>): Promise<StockPolicy> {
  try {
    const checks = await Promise.all([
      db.from("orders").select("id").eq("channel", "demo").limit(1),
      db.from("inventory_movements").select("id").or("reason.ilike.*[DEMO]*,reference.ilike.*[DEMO]*").limit(1),
    ]);
    if (checks.some(c => c.data?.length)) return "demo";
    return checks.some(c => c.error || !c.data) ? "unknown" : "allow";
  } catch {
    return "unknown";
  }
}
