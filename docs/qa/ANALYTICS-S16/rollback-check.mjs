// LOCAL STACK ONLY (throwaway jojo-s15). Rehearses a REAL S16 database rollback and roll-forward
// with the app running, to show what staff would see if the three functions were removed.
//   . ./tmp/s15run/Use-S15Supabase.ps1
//   node docs/qa/ANALYTICS-S16/rollback-check.mjs
// 1. Drops the three S16 functions (the statements at the top of rollback.sql), reloads the API cache.
// 2. Website Journey must still load, Top products must still work, and only the Opportunities
//    view says "Data unavailable · Try again". 3. Re-applies the S16 migration file; it comes back.
//    A finally block always re-applies it.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
if (!/^http:\/\/127\.0\.0\.1:63321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) throw new Error("BLOCKED: throwaway jojo-s15 stack only");
const DB = "supabase_db_jojo-s15";
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const MIGRATION = join(here, "../../../supabase/migrations/20261222121600_product_opportunities.sql");
const sql = query => execFileSync("docker", ["exec", "-i", DB, "psql", "-X", "-At", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
  { input: query, encoding: "utf8" }).trim();
const results = { checks: [], pageErrors: [] };
function check(name, ok, detail) {
  results.checks.push({ name, ok: !!ok, ...(detail === undefined ? {} : { detail }) });
  console.log((ok ? "ok    " : "FAIL  ") + name + (detail === undefined ? "" : "  " + JSON.stringify(detail)));
  if (!ok) throw new Error("ASSERTION FAILED: " + name);
}
const exists = () => sql(`select to_regprocedure('public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text)') is not null
  and to_regprocedure('jojo_private.web_stock_views(timestamptz)') is not null and to_regprocedure('jojo_private.web_clean_from()') is not null;`) === "t";
const marked = sql(`insert into jojo_private.web_coverage(started) values (now()-interval '3 days') on conflict (singleton) do nothing returning 1;`) === "1";

const browser = await chromium.launch();
try {
  check("before: the three S16 functions exist", exists());
  sql(`drop function public.jojo_analytics_product_opportunities(timestamptz,timestamptz,text,text,text,text,text);
    drop function jojo_private.web_stock_views(timestamptz);
    drop function jojo_private.web_clean_from();
    notify pgrst, 'reload schema';`);
  check("rolled back: the three functions are gone", !exists());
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
  const load = async () => { await page.goto(JOURNEY, { waitUntil: "load" }); await page.locator("#products").waitFor({ timeout: 30000 }); await page.waitForTimeout(2500); };
  const opportunities = page.locator('#products [data-pane="opportunities"]');
  await load();
  check("the page still loads; Top products still shows its three lists",
    (await page.locator('#products [data-pane="rankings"] h3').count()) === 3 &&
    (await page.locator('#products [data-pane="rankings"] [role="status"]').count()) === 0);
  await page.locator("#products").getByRole("radio", { name: /^Opportunities/ }).click();
  await page.waitForTimeout(500);
  check("only Opportunities says Data unavailable · Try again (never an empty list or zeros)",
    (await opportunities.locator('[role="status"]').count()) === 1 && (await opportunities.locator("li[data-sku]").count()) === 0);
  check("the other panels are unaffected (the funnel split still answers)", (await page.locator('#funnel [role="status"]').count()) === 0);
  await page.locator("#products").screenshot({ path: join(here, "rollback-en-1440.jpg"), type: "jpeg", quality: 72 });

  sql(readFileSync(MIGRATION, "utf8"));
  check("rolled forward: the migration file restores the three functions", exists());
  await new Promise(resolve => setTimeout(resolve, 2500));
  await load();
  await page.locator("#products").getByRole("radio", { name: /^Opportunities/ }).click();
  await page.waitForTimeout(500);
  check("Opportunities answers again, with no retry message", (await opportunities.locator('[role="status"]').count()) === 0);
  check("no uncaught page errors", results.pageErrors.length === 0, results.pageErrors);
  results.passed = true;
} finally {
  if (!exists()) sql(readFileSync(MIGRATION, "utf8")); // never leave the stack without S16
  if (marked) sql("delete from jojo_private.web_coverage;");
  results.restored = exists();
  console.log("restored: " + results.restored);
  writeFileSync(join(here, "rollback-results.json"), JSON.stringify(results, null, 2) + "\n");
  await browser.close();
}
