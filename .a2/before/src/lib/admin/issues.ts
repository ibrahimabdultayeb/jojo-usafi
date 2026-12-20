import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { allRows } from "./pagination";

export async function countOpenIssues() {
  const db = await getServerSupabase();
  const { count, error } = await db.from("order_issues").select("id", { count: "exact", head: true }).eq("status", "open");
  if (error || count === null) throw new Error("Issue count unavailable");
  return count;
}

export async function getIssues(orderId?: string) {
  const access = await authorize("orders.view");
  if (!access.ok) return { error: access.message, data: null };
  const db = await getServerSupabase();
  const result = await allRows((from, to) => {
    const query = db.from("order_issues")
      .select("id,order_id,kind,message,created_at,status,orders(order_number)", { count: "exact" });
    return (orderId ? query.eq("order_id", orderId) : query.eq("status", "open"))
      .order("created_at").order("id").range(from, to);
  });
  if (result.error || !result.data) throw new Error("Could not load order issues. Please try again.");
  return { error: null, data: result.data };
}
