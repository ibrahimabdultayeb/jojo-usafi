// LOCAL STACK ONLY: creates two disposable staff logins (an Owner and a Manager)
// so the Website and Settings screens can be photographed. Refuses to run
// against anything but the loopback Supabase address. The password is a
// throwaway for the throwaway local database and is not a real credential.
//
// Run from the repo root with the local stack's NEXT_PUBLIC_SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY in the environment:  node docs/qa/ADM-WEBSITE/seed-local-staff.mjs
import { createRequire } from "node:module";

const require = createRequire(process.cwd() + "/package.json");
const { createClient } = require("@supabase/supabase-js");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/^http:\/\/127\.0\.0\.1:/.test(url ?? "")) throw new Error("BLOCKED: not the local stack");
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const password = "Local-Proof-2026-x!";

for (const [email, name, role] of [
  ["proof.owner@example.test", "Proof Owner", "owner"],
  ["proof.manager@example.test", "Proof Manager", "manager"],
]) {
  const existing = await db.from("admin_profiles").select("id").eq("email", email).maybeSingle();
  if (existing.data) { console.log("exists", email); continue; }
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw created.error;
  const inserted = await db.from("admin_profiles").insert({
    auth_user_id: created.data.user.id, full_name: name, email, role, active: true,
  });
  if (inserted.error) throw inserted.error;
  console.log("created", email, role);
}
