// Run from the repository root. Never use the terminal's default database.
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const env = { ...process.env };
for (const name in env) if (/SUPABASE|DATABASE_URL|^POSTGRES_/.test(name)) delete env[name];
const status = spawnSync(process.execPath, ["node_modules/supabase/dist/supabase.js", "status", "-o", "env"], {
  encoding: "utf8", env, windowsHide: true,
});
assert.equal(status.status, 0, "Local Supabase must be running");
const local = Object.fromEntries([...status.stdout.matchAll(/^([A-Z_]+)="([^"]*)"$/gm)].map(([,k,v]) => [k,v]));
assert.match(local.API_URL ?? "", /^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/);
assert(local.ANON_KEY && local.SERVICE_ROLE_KEY, "Local keys required");
const baseline = process.argv[2] === "--baseline";
if (baseline) process.argv.splice(2,1);
const origin = baseline ? "http://127.0.0.1:34262" : "http://127.0.0.1:34261";
Object.assign(env, {
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: local.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: local.SERVICE_ROLE_KEY, APP_ENV: "staging",
  NEXT_PUBLIC_SITE_URL: origin, SIDEBAR_ORIGIN: origin, QA_APP_ORIGIN: origin, NEXT_TELEMETRY_DISABLED: "1",
});
const [action, ...args] = process.argv.slice(2);
const npm = ["build","lint","typecheck","test","i18n:check"].includes(action);
const windows = process.platform === "win32";
console.log("Local only", local.API_URL, action);
const child = spawnSync(npm ? (windows ? "npm.cmd run " + action : "npm") : process.execPath,
  npm ? (windows ? [] : ["run",action]) : [action, ...args],
  { env, shell: npm && windows, stdio: "inherit", windowsHide: true });
if (child.error) throw child.error;
console.log("Exit", child.status);
process.exitCode = child.status ?? 1;
