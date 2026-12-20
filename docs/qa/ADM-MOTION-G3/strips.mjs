// node docs/qa/ADM-MOTION-G3/strips.mjs <outDir> [only=1440-normal,...] — ADM-MOTION G3 frame strips. LOCAL ONLY.
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { strip, prepareContext, sleep } from "../ADM-MOTION-R0/strip.mjs";

const [out, only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const base = process.env.G3_BASE ?? "http://127.0.0.1:3007"; // a local `next start` on the local Supabase stack
const EMAIL = "proof.manager@example.test", PASSWORD = "Local-Proof-2026-x!", TEMP = "Local-Proof-2026-y!";
const browser = await chromium.launch();
const results = [];

async function ctx(size, reduced) {
  const opts = size === 1440 ? { viewport: { width: 1440, height: 900 } } : { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
  const context = await browser.newContext({ ...opts, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route("**/*", (r) => { const u = new URL(r.request().url()); return ["127.0.0.1", "localhost"].includes(u.hostname) ? r.continue() : r.abort(); });
  await prepareContext(context);
  return context;
}
async function signedIn(size, reduced) {
  const context = await ctx(size, reduced);
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await page.fill("#email", EMAIL); await page.fill("#password", PASSWORD);
  await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("/sign-in"), { timeout: 20000 }), page.click("button[type=submit]")]);
  return [context, page];
}
const card = ".admin-auth-card, .admin-setup-panel";
async function run(page, tag, id, title, action, opts = {}) {
  const r = await strip(page, out, `${tag}-${id}`, `${title} · ${tag}`, action, { settle: 1200, ...opts });
  const probe = await page.evaluate(() => ({ focus: window.__d(document.activeElement), email: document.querySelector("#email")?.value ?? null })).catch(() => null);
  results.push({ ...r, probe });
  console.log(r.id, r.error ?? "", "cls", r.cls, "focus", r.focus?.after, "kb", r.image?.kb);
}

for (const size of [1440, 390]) for (const reduced of [false, true]) {
  const tag = `${size}-${reduced ? "reduced" : "normal"}`;
  if (only && !only.split(",").includes(tag)) continue;
  // Signed out: load, switch to forgot, failed sign-in, setup
  {
    const context = await ctx(size, reduced); const page = await context.newPage();
    await page.goto(base + "/admin/forgot-password", { waitUntil: "networkidle" });
    await run(page, tag, "a1-load", "Sign-in first load", () => page.goto(base + "/admin/sign-in", { waitUntil: "commit" }));
    await page.waitForLoadState("networkidle");
    await run(page, tag, "a2-to-forgot", "Sign in → forgot password", () => page.click("a[href='/admin/forgot-password']"));
    await page.waitForLoadState("networkidle");
    await run(page, tag, "a3-to-sign-in", "Forgot password → sign in", () => page.click("a[href='/admin/sign-in']"));
    await page.waitForLoadState("networkidle"); await sleep(500);
    await page.fill("#email", EMAIL); await page.fill("#password", "wrong-password-1");
    await run(page, tag, "a4-failed", "Failed sign-in (wrong password)", () => page.click("button[type=submit]"), { clip: card, settle: 1500 });
    await run(page, tag, "a5-setup", "Setup (already set up) load", () => page.goto(base + "/admin/setup", { waitUntil: "commit" }));
    // A made-up address per run (no account, so no email is sent), clear of the per-address limit.
    await page.goto(base + "/admin/forgot-password", { waitUntil: "networkidle" });
    await page.fill("#email", `nobody-${tag}-${Date.now()}@example.test`);
    await run(page, tag, "a6-forgot-sent", "Forgot password → check your email", () => page.click("button[type=submit]"), { clip: card, settle: 1500 });
    // Passes the browser's email check, refused by the server: the error takes the subtitle's place.
    await page.goto(base + "/admin/forgot-password", { waitUntil: "networkidle" });
    await page.fill("#email", "a@b");
    await run(page, tag, "a8-forgot-invalid", "Forgot password: address refused", () => page.click("button[type=submit]"), { clip: card, settle: 1500 });
    // Successful sign-in and redirect, at real speed for the network part
    await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
    await page.fill("#email", EMAIL); await page.fill("#password", PASSWORD);
    await run(page, tag, "a7-success", "Successful sign-in → workspace", () => page.click("button[type=submit]"), { times: [0, 60, 120, 200, 400, 800], settle: 2500 });
    await context.close();
  }
  // Set password: load, then save a temporary password (and put the original back afterwards)
  {
    const [context, page] = await signedIn(size, reduced);
    await run(page, tag, "b1-set-load", "Set password load (signed in)", () => page.goto(base + "/admin/set-password", { waitUntil: "commit" }));
    await page.waitForSelector("#again", { timeout: 15000 });
    await page.fill("#password", "short"); await page.fill("#again", "short");
    await run(page, tag, "b2-set-invalid", "Set password: too short", () => page.click("button[type=submit]"), { clip: card });
    await page.fill("#password", TEMP); await page.fill("#again", TEMP);
    await run(page, tag, "b3-set-saved", "Set password → saved → dashboard", () => page.click("button[type=submit]"), { times: [0, 60, 120, 200, 400, 800], settle: 2500 });
    // Restore the disposable account's password (not photographed).
    await page.goto(base + "/admin/set-password", { waitUntil: "networkidle" });
    await page.waitForSelector("#again", { timeout: 15000 });
    await page.fill("#password", PASSWORD); await page.fill("#again", PASSWORD);
    await page.click("button[type=submit]");
    await page.waitForURL((u) => u.pathname === "/admin", { timeout: 20000 });
    console.log(tag, "password restored");
    await context.close();
  }
}
writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 1));
await browser.close();
