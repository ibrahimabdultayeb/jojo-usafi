// LOCAL STACK ONLY: creates one disposable Order staff login so the Progress
// page can be photographed without money rows. Companion to
// docs/qa/ADM-WEBSITE/seed-local-staff.mjs (which creates the Owner and Manager).
// Refuses to run against anything but the loopback Supabase address. The
// password is a throwaway for the throwaway local database, not a real credential.
//
//   node docs/qa/ANALYTICS-S3/seed-order-staff.mjs
import { createRequire } from "node:module";

const require = createRequire(process.cwd() + "/package.json");
const { createClient } = require("@supabase/supabase-js");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/^http:\/\/127\.0\.0\.1:/.test(url ?? "")) throw new Error("BLOCKED: not the local stack");
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const [email, name, role] = ["proof.staff@example.test", "Proof Order Staff", "order_staff"];

const existing = await db.from("admin_profiles").select("id").eq("email", email).maybeSingle();
if (existing.data) {
  console.log("exists", email);
} else {
  const created = await db.auth.admin.createUser({ email, password: "Local-Proof-2026-x!", email_confirm: true });
  if (created.error) throw created.error;
  const inserted = await db.from("admin_profiles").insert({
    auth_user_id: created.data.user.id, full_name: name, email, role, active: true,
  });
  if (inserted.error) throw inserted.error;
  console.log("created", email, role);
}
