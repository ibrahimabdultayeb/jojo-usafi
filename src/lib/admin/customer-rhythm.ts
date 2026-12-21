import "server-only";
import { getServerSupabase } from "@/lib/supabase/server";
import { authorize } from "./authorize";
import { parseRhythm } from "./customer-rhythm-model";

export async function getCustomerRhythm() {
  const auth = await authorize("analytics.view");
  if (!auth.ok) return { state: "forbidden" } as const;
  try {
    const db = await getServerSupabase();
    const { data, error } = await db.rpc("jojo_customer_rhythm");
    if (error?.code === "42501") return { state: "forbidden" } as const;
    if (error) return { state: "unavailable" } as const;
    return { state: "ready", report: parseRhythm(data) } as const;
  } catch {
    return { state: "unavailable" } as const;
  }
}
