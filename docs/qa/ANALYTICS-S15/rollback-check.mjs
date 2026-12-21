// LOCAL STACK ONLY (throwaway jojo-s15). Rehearses a REAL S15 database rollback and roll-forward
// with the app running, to show what staff would see if the two functions were removed.
//   . ./tmp/s15run/Use-S15Supabase.ps1
//   node docs/qa/ANALYTICS-S15/rollback-check.mjs
// 1. Drops both S15 functions (the two statements in rollback.sql) and reloads the API cache.
// 2. Website Journey must still load; only the three S15 parts say "Data unavailable · Try again".
// 3. Re-applies the S15 migration file; the parts come back. A finally block always re-applies it.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
if (!/^http:\/\/127\.0\.0\.1:63321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) throw new Error("BLOCKED: throwaway jojo-s15 stack only");
const DB = "supabase_db_jojo-s15";
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const MIGRATION = join(here, "../../../supabase/migrations/20261222110000_web_funnel_split.sql");
const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();
const results = { checks: [], pageErrors: [] };
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) throw new Error("ASSERTION FAILED: " + name);
}
const exists = () => sql(`select to_regprocedure('public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text)') is not null
  and to_regprocedure('jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text)') is not null;`) === "t";

// Three visits today, so the restored parts have something to show (all under Other: fewer than 30).
const marked = sql(`insert into jojo_private.web_coverage(started) values (now()-interval '3 days') on conflict (singleton) do nothing returning 1;`) === "1";
const sessions = [randomUUID(), randomUUID(), randomUUID()];
sql(`insert into public.web_events(session_id,event,path,locale,source,device,occurred_at) values ${sessions.map((id, i) =>
  `('${id}','page_view','${["/", "/shop", "/contact"][i]}','${i ? "sw" : "en"}','direct','mobile',now()-interval '20 minutes')`).join(",")};`);

const browser = await chromium.launch();
try {
  check("before: both S15 functions exist", exists());
  sql(`drop function public.jojo_analytics_funnel_by(timestamptz,timestamptz,text,text,text,text,text,text);
    drop function jojo_private.web_funnel_sessions(timestamptz,timestamptz,text,text,text,text,text);
    notify pgrst, 'reload schema';`);
  check("rolled back: both functions are gone", !exists());
  await new Promise(resolve => setTimeout(resolve, 2500));

  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
  await context.addCookies([{ name: "jojo_admin_lang", value: "en", url: base }]);
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "load" });
  await page.locator("#email").fill("proof.owner@example.test");
  await page.locator("#password").fill("Local-Proof-2026-x!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
  const load = async () => { await page.goto(JOURNEY, { waitUntil: "load" }); await page.locator("#split").waitFor({ timeout: 30000 }); await page.waitForTimeout(2500); };
  await load();
  const unavailable = async id => (await page.locator(`#${id} [role="status"]`).count()) > 0;
  check("the page still loads, with the existing funnel cards", (await page.locator("#funnel div[data-step]").count()) === 4);
  check("the Split by control is still shown", await page.locator('#split select[name="split-by"]').count() === 1);
  check("the split, exits and checkout parts each say Data unavailable · Try again (never zeros)",
    await unavailable("funnel") && await unavailable("exits") && await unavailable("abandoned") &&
    (await page.locator("#funnel li[data-group], #exits li[data-path], #abandoned li[data-group]").count()) === 0);
  check("other panels are unaffected (sources still listed)", (await page.locator("#sources li").count()) >= 1);
  await page.locator("#funnel").screenshot({ path: join(here, "rollback-en-1440.jpg"), type: "jpeg", quality: 72 });

  sql(readFileSync(MIGRATION, "utf8"));
  check("rolled forward: the migration file restores both functions", exists());
  await new Promise(resolve => setTimeout(resolve, 2500));
  await load();
  check("the three parts are back, with no retry message",
    !(await unavailable("funnel")) && !(await unavailable("exits")) && !(await unavailable("abandoned")));
  check("3 visits under 30: one Other row, and three exit pages",
    (await page.locator("#funnel li[data-group]").evaluateAll(items => items.map(i => i.dataset.group))).join() === "other" &&
    (await page.locator("#exits li[data-path]").count()) === 3);
  check("no uncaught page errors", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  if (!exists()) sql(readFileSync(MIGRATION, "utf8")); // never leave the stack without S15
  sql(`delete from public.web_events where session_id in (${sessions.map(id => `'${id}'`).join(",")});
    ${marked ? "delete from jojo_private.web_coverage;" : ""}`);
  results.restored = exists();
  results.cleanedUp = sql(`select count(*) from public.web_events where session_id in (${sessions.map(id => `'${id}'`).join(",")});`) === "0";
  console.log("restored: " + results.restored + "; cleaned up: " + results.cleanedUp);
  writeFileSync(join(here, "rollback-results.json"), JSON.stringify(results, null, 2) + "\n");
  await browser.close();
}
