#!/usr/bin/env node
import { createClient } from "@supabase/supabase-js";
import { pathToFileURL } from "node:url";

export const REASON = "Launch opening stock reset to 0 (Owner approved 14 Dec 2026)";
class SafeError extends Error {}
/** @returns {never} */
const fail = message => { throw new SafeError(message); };
const keyOf = row => row.product_id + "/" + row.location_code;
const identity = row => ({ product_id: row.product_id, location_code: row.location_code });
const COLUMNS = "product_id,location_code,on_hand,reserved";

// Exact counts plus pagination: neither API row limits nor an empty RLS result
// may masquerade as a successful reset. Run while stock/order writers are paused.
async function readAll(db, table, columns) {
  const rows = [];
  let expected;
  for (;;) {
    const result = await db.from(table).select(columns, { count: "exact" })
      .order("product_id").order("location_code").range(rows.length, rows.length + 199);
    if (result.error || !Array.isArray(result.data) || !Number.isSafeInteger(result.count))
      fail("Could not read complete " + table + "; no success can be claimed.");
    if (expected === undefined) expected = result.count;
    if (result.count !== expected) fail("Row count changed during scan; pause other writers and retry.");
    rows.push(...result.data);
    if (rows.length === expected) break;
    if (!result.data.length || rows.length > expected) fail("Incomplete " + table + " scan.");
  }
  if (!rows.length || new Set(rows.map(keyOf)).size !== rows.length)
    fail("Empty or duplicate " + table + " rows; refusing a false pass.");
  return rows;
}

function validateRows(rows) {
  for (const row of rows) {
    if (!row.product_id || !row.location_code || !Number.isSafeInteger(row.on_hand)
      || !Number.isSafeInteger(row.reserved) || row.on_hand < 0 || row.reserved < 0
      || row.reserved > row.on_hand) fail("Invalid inventory quantities.");
  }
}

async function snapshot(db) {
  const rows = await readAll(db, "inventory", COLUMNS);
  validateRows(rows);
  const ledger = await readAll(db, "inventory_ledger_check",
    COLUMNS + ",ledger_on_hand,ledger_reserved,matches");
  const byKey = new Map(ledger.map(row => [keyOf(row), row]));
  const drift = rows.filter(row => {
    const check = byKey.get(keyOf(row));
    return !check || check.matches !== true || check.on_hand !== row.on_hand
      || check.reserved !== row.reserved || check.ledger_on_hand !== row.on_hand
      || check.ledger_reserved !== row.reserved;
  });
  if (byKey.size !== rows.length || drift.length)
    fail("Ledger drift or concurrent inventory change detected; stock count cannot repair pre-existing drift.");
  return rows;
}

async function currentRow(db, row) {
  const result = await db.from("inventory").select(COLUMNS)
    .eq("product_id", row.product_id).eq("location_code", row.location_code).single();
  if (result.error || !result.data) fail("Could not recheck inventory row.");
  validateRows([result.data]);
  return result.data;
}

function rpcFailure(error) {
  // Never echo arbitrary API messages: they may contain credentials or other data.
  if (error?.code === "42501") return "RPC denied stock permission; Owner access may have changed.";
  if (error?.code === "23514") return "RPC rejected a stock constraint; zero cannot be below reserved stock.";
  if (error?.code === "PGRST202" || error?.code === "42883") return "Official jojo_count_stock RPC is unavailable.";
  return "Official stock-count RPC failed; no direct-write fallback attempted.";
}

export async function zeroOpeningStock(db, { email, password, dryRun = false }) {
  let signedIn = false;
  try {
    if (!email || !password) fail("OWNER_EMAIL and OWNER_PASSWORD are required.");
    const login = await db.auth.signInWithPassword({ email, password });
    if (login.error || !login.data?.user?.id) fail("Owner sign-in failed.");
    signedIn = true;
    const profile = await db.from("admin_profiles").select("id,role,active")
      .eq("auth_user_id", login.data.user.id).single();
    if (profile.error || !profile.data?.id || profile.data?.role !== "owner" || profile.data?.active !== true)
      fail("An active real Owner account is required; managers are not accepted.");
    const before = await snapshot(db);
    const skipped = before.filter(row => row.reserved > 0)
      .map(row => ({ ...identity(row), reserved: row.reserved, reason: "reserved stock" }));
    const unsupported = before.filter(row => row.on_hand !== 0 && row.reserved === 0 && row.location_code !== "main")
      .map(row => ({ ...identity(row), reason: "jojo_count_stock only supports main" }));
    const eligible = before.filter(row => row.on_hand !== 0 && row.reserved === 0 && row.location_code === "main");
    const counts = { rows_to_change: eligible.length,
      total_units_removed: eligible.reduce((sum, row) => sum + row.on_hand, 0),
      skipped_reserved: skipped.length, unsupported_locations: unsupported.length };
    if (dryRun) return { counts, skipped, unsupported, dryRun: true };
    let changed = 0;
    const failures = [];
    for (const candidate of eligible) {
      const row = await currentRow(db, candidate);
      if (row.reserved > 0) {
        skipped.push({ ...identity(row), reserved: row.reserved, reason: "reserved after preflight" });
        continue;
      }
      if (row.on_hand === 0) continue;
      const result = await db.rpc("jojo_count_stock", {
        p_product_id: row.product_id, p_counted: 0, p_reason: REASON,
      });
      if (result.error) {
        // If a reservation won the RPC's row lock, the RPC refuses zero safely.
        const latest = await currentRow(db, row);
        if (latest.reserved > 0) {
          skipped.push({ ...identity(latest), reserved: latest.reserved, reason: "reserved before RPC lock" });
          continue;
        }
        failures.push({ ...identity(row), reason: rpcFailure(result.error) });
        break;
      }
      if (result.data?.on_hand !== 0 || result.data?.reserved !== 0
        || typeof result.data?.changed !== "boolean") {
        failures.push({ ...identity(row), reason: "RPC returned an unexpected result; verify before retry." });
        break;
      }
      if (result.data.changed) changed++;
    }
    // Re-read every location and the ledger, including skipped rows and no-op runs.
    const after = await snapshot(db);
    const sameRows = after.length === before.length
      && after.every(row => before.some(old => keyOf(old) === keyOf(row)));
    const remaining = after.filter(row => row.on_hand !== 0 || row.reserved !== 0);
    return { counts, changed, skipped, unsupported, failures,
      remaining: remaining.map(row => ({ ...identity(row), on_hand: row.on_hand, reserved: row.reserved })),
      verified: sameRows && remaining.length === 0 && failures.length === 0,
      ledger_drift: 0, dryRun: false };
  } catch (error) {
    if (error instanceof SafeError) throw error;
    fail("Reset failed; partial application is possible. Verify inventory and ledger before retrying.");
  } finally {
    if (signedIn) {
      // Revoke only this script's session, never the Owner's other sessions.
      try { await db.auth.signOut({ scope: "local" }); } catch { /* in-memory session is discarded */ }
    }
  }
}

export function readConfig(env) {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !env.OWNER_EMAIL || !env.OWNER_PASSWORD)
    fail("Set SUPABASE_URL, SUPABASE_ANON_KEY, OWNER_EMAIL and OWNER_PASSWORD.");
  let parsed;
  try { parsed = new URL(url); } catch { fail("Invalid Supabase URL."); }
  if (parsed.username || parsed.password || parsed.search || parsed.hash
    || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(parsed.hostname))))
    fail("Use HTTPS Supabase or HTTP loopback only; URL credentials/query/fragment are forbidden.");
  let role;
  try { role = JSON.parse(Buffer.from(anonKey.split(".")[1], "base64url").toString()).role; } catch { /* not an anon JWT */ }
  if (role !== "anon") fail("SUPABASE_ANON_KEY must be an anon JWT, never a service-role/secret key.");
  return { url, anonKey, email: env.OWNER_EMAIL, password: env.OWNER_PASSWORD };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || args.some(arg => arg !== "--dry-run"))
    fail("Usage: node scripts/zero-opening-stock.mjs [--dry-run]");
  const config = readConfig(process.env);
  const db = createClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const result = await zeroOpeningStock(db, { email: config.email, password: config.password, dryRun: args.includes("--dry-run") });
  // stdout is counts only in dry run; requested skipped-row identities go to stderr.
  console.log(JSON.stringify(result.dryRun ? result.counts : {
    ...result.counts, changed: result.changed, remaining: result.remaining.length,
    ledger_drift: result.ledger_drift, verified: result.verified,
  }));
  for (const row of [...result.skipped, ...result.unsupported, ...(result.failures ?? [])])
    console.error(JSON.stringify(row));
  if (!result.dryRun && !result.verified) {
    for (const row of result.remaining) console.error(JSON.stringify({ ...row, reason: "nonzero after verification" }));
    process.exitCode = 1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(error instanceof SafeError ? error.message : "Reset failed; partial application possible. Review before retry.");
    process.exitCode = 1;
  });
}
