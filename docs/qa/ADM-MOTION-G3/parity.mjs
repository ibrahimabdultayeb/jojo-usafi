// Settled auth screens for pixel parity: node docs/qa/ADM-MOTION-G3/parity.mjs <outDir>
// LOCAL ONLY. Captures 8 sign-in screens at 1440x900 and 390x844, motion on and reduced,
// after everything has settled. Exact rendering (software, one raster thread, full raster).
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const base = process.env.G3_BASE ?? "http://127.0.0.1:3007"; // a local `next start` on the local Supabase stack
const sizes = [["1440", { viewport: { width: 1440, height: 900 } }], ["390", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]];
const browser = await chromium.launch({ args: ["--disable-gpu", "--num-raster-threads=1", "--disable-partial-raster"] });

async function ctx(opts, reduced) {
  const context = await browser.newContext({ ...opts, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route("**/*", (r) => { const u = new URL(r.request().url()); return ["127.0.0.1", "localhost"].includes(u.hostname) ? r.continue() : r.abort(); });
  return context;
}
async function signIn(context) {
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await page.fill("#email", "proof.manager@example.test");
  await page.fill("#password", "Local-Proof-2026-x!");
  await Promise.all([page.waitForURL((u) => !u.pathname.endsWith("/sign-in"), { timeout: 30000 }), page.click("button[type=submit]")]);
  await page.close();
}
async function shot(context, file, url) {
  const page = await context.newPage();
  await page.goto(base + url, { waitUntil: "networkidle" });
  // The shared animated background canvas (unchanged by G3) never holds still; hide it in both builds.
  await page.addStyleTag({ content: ".admin-waves { visibility: hidden !important; }" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(2000);
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${out}/${file}.png`, fullPage: true, caret: "hide" });
  await page.close();
}

// Arrived by clicking the links (sign in → forgot password → sign in), settled.
async function navigated(context, tag) {
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".admin-waves { visibility: hidden !important; }" });
  await page.waitForTimeout(800);
  for (const [name, path] of [["nav-forgot", "/admin/forgot-password"], ["nav-sign-in", "/admin/sign-in"]]) {
    const from = path.endsWith("forgot-password") ? "/admin/forgot-password" : "/admin/sign-in";
    await page.click(`a[href='${from}']`);
    await page.waitForURL((u) => u.pathname === path, { timeout: 15000 });
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2000);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${tag}-${name}.png`, fullPage: true, caret: "hide" });
  }
  await page.close();
}

// Forgot password → "check your email" → "Use another email": both settled states.
// A made-up address with no account (no email is sent); the same text on both builds.
async function forgotRoundTrip(context, tag) {
  const page = await context.newPage();
  await page.goto(base + "/admin/forgot-password", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".admin-waves { visibility: hidden !important; }" });
  await page.fill("#email", "nobody@example.test");
  await page.click("button[type=submit]");
  const again = page.getByRole("button", { name: "Use another email or request a new link" });
  await again.waitFor({ timeout: 15000 });
  for (const [name, act] of [["forgot-sent", null], ["forgot-again", () => again.click()]]) {
    if (act) { await act(); await page.waitForSelector("#email"); }
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2000);
    await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
    await page.mouse.move(0, 0);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${tag}-${name}.png`, fullPage: true, caret: "hide" });
  }
  await page.close();
}

for (const [size, opts] of sizes) for (const reduced of [false, true]) {
  const tag = `${size}-${reduced ? "reduced" : "normal"}`;
  const anon = await ctx(opts, reduced);
  for (const [name, url] of [["sign-in", "/admin/sign-in"], ["forgot", "/admin/forgot-password"], ["forgot-link", "/admin/forgot-password?problem=link"], ["set-password-anon", "/admin/set-password"], ["setup", "/admin/setup"]]) await shot(anon, `${tag}-${name}`, url);
  await navigated(anon, tag);
  await forgotRoundTrip(anon, tag);
  await anon.close();
  const staff = await ctx(opts, reduced);
  await signIn(staff);
  for (const [name, url] of [["signed-in", "/admin/sign-in"], ["set-password", "/admin/set-password"], ["setup-signed-in", "/admin/setup"]]) await shot(staff, `${tag}-${name}`, url);
  await staff.close();
  console.log("ok", tag);
}
await browser.close();
