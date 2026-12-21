import type { Session, SupabaseClient } from "@supabase/supabase-js";

export const base: string;
export const env: Record<string, string>;
export function sql(input: string): string;
export function anon(): SupabaseClient;
export function service(): SupabaseClient;
export function login(role: "owner" | "manager" | "order_staff" | "nonstaff"): Promise<{
  client: SupabaseClient; email: string; password: string; session: Session; id: string;
}>;
