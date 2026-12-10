import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";
import { assertLocalEnvironment, localFetch } from "../../scripts/lib/local-db-environment.mjs";
import { mintToken, writeManifest } from "./run-context";

export async function setup() {
  assertLocalEnvironment();
  globalThis.fetch = localFetch() as typeof fetch;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const db = createClient(url, key, options);
  const existing = await db.from("admin_profiles").select("id", { count: "exact", head: true });
  if (existing.error || existing.count !== 0) throw new Error("BLOCKED: local DB must be freshly reset");
  const email = `local-baseline-${randomUUID()}@jojo-usafi.test`;
  const password = `Zz!${createHash("sha256").update(key + randomUUID()).digest("hex")}`;
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error) throw new Error("Local baseline Auth creation failed");
  const owner = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, options);
  const login = await owner.auth.signInWithPassword({ email, password });
  if (login.error) throw new Error("Local baseline sign-in failed");
  const claim = await owner.rpc("jojo_claim_first_owner", { p_full_name: "LOCAL TEST ONLY baseline Owner" });
  if (claim.error) throw new Error("Local baseline Owner bootstrap failed: " + claim.error.message);
  const { seedLocalCatalogue } = await import("../../scripts/lib/local-db-catalogue.mjs");
  await seedLocalCatalogue(db);
  const profiles = await db.from("admin_profiles").select("*").order("id");
  const audit = await db.from("audit_events").select("*").order("id");
  if (profiles.error || audit.error) throw new Error("Local baseline snapshot failed");
  writeManifest({ token: mintToken(), startedAt: new Date().toISOString(), previousToken: null,
    realAdminProfiles: profiles.data!, realAuditEvents: audit.data! });
  const { createFixtures } = await import("./fixtures");
  await createFixtures();
  // Retain disposable local evidence. Reset explicitly before another complete run.
  return () => { console.log("LOCAL ONLY: fixtures retained; reset before the next DB run."); };
}
