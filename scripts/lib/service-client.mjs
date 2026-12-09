import { createClient } from "@supabase/supabase-js";
import { DEV_PROJECT_REF } from "./target-verify.mjs";
export function serviceClientFor(target, env = process.env, factory = createClient) {
  if (target?.projectRef !== DEV_PROJECT_REF ||
      env.NEXT_PUBLIC_SUPABASE_URL !== `https://${DEV_PROJECT_REF}.supabase.co`) throw new Error("BLOCKED: target.api");
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("BLOCKED: credentials.service");
  return factory(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error" }) },
  });
}
