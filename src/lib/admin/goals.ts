import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { can, type Role } from "./permissions";
import { getProgressDays, type ProgressRow } from "./progress";
import { goalModel, reportSchema } from "./goals-model";

/** An unavailable report is never an empty list. Only the Owner's form
 * needs three prior months. The overview never sends suggestions. */
export async function getGoals(weeks: ProgressRow[], role: Role, compact = false) {
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_progress_goals");
    if (error) return null;
    const report = reportSchema.parse(data);
    if (!can(role, "analytics.view")) report.goals = report.goals.filter(g => g.metric !== "productSales");
    const editor = role === "owner" && !compact;
    const active = report.goals.some(g => g.startsOn <= report.today);
    const days = editor || active ? await getProgressDays(editor ? 124 : 66) : [];
    if (!days) return null;
    return goalModel(report, weeks, days, editor);
  } catch {
    return null;
  }
}
