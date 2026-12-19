import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { env, origin } from "./local.mjs";
import { localFetch } from "../../../scripts/lib/local-db-environment.mjs";

// Existing synthetic Docker Owner only. No invitations, email delivery, password
// changes, account creation or persisted browser state.
export async function owner(context) {
  Object.assign(process.env, env);
  const global = { fetch: localFetch() };
  const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL,env.SUPABASE_SERVICE_ROLE_KEY,{
    global,auth:{persistSession:false,autoRefreshToken:false},
  });
  const profiles = await db.from("admin_profiles").select("email,auth_user_id").eq("role","owner").eq("active",true);
  const test = profiles.data?.find(p => p.auth_user_id && /@(?:example\.(?:com|org)|[^@]+\.(?:test|invalid))$/i.test(p.email));
  if (!test) throw new Error("No local synthetic owner");
  const user = await db.auth.admin.getUserById(test.auth_user_id);
  if (user.data.user?.email !== test.email) throw new Error("Local identity mismatch");
  const link = await db.auth.admin.generateLink({type:"magiclink",email:test.email});
  if (link.error) throw new Error("Local sign-in link unavailable");
  const session = new Map();
  const client = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL,env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{
    global,cookies:{getAll:()=>[],setAll:items=>items.forEach(({name,value})=>session.set(name,value))},
  });
  const signed = await client.auth.verifyOtp({type:"email",token_hash:link.data.properties.hashed_token});
  if (signed.error || signed.data.user?.id !== test.auth_user_id) throw new Error("Local sign-in failed");
  await context.addCookies([...session].map(([name,value])=>({name,value,url:origin})));
}
