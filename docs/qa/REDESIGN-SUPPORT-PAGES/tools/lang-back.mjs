// Probe: switch language from the menu on Track Order, then press Back. Local only.
//   node lang-back.mjs [390x844]
import { chromium } from "playwright";

const BASE = process.env.SUPPORT_BASE ?? "http://[::1]:3407";
const [w, h] = (process.argv[2] ?? "390x844").split("x").map(Number);
const wait = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
for (const firstCloseWithBack of [false, true]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.route("**/*", r => { const u = new URL(r.request().url()); return (u.port === "3407" || u.port === "54321") && u.pathname !== "/api/events" ? r.continue() : r.abort(); });
  // Only the FIRST document gets the preset; later documents keep whatever the switch stored.
  await context.addInitScript(() => { if (!sessionStorage.getItem("probe-seeded")) { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); sessionStorage.setItem("probe-seeded", "1"); } });
  const page = await context.newPage();
  const steps = [];
  const note = async label => steps.push(`${label}: ${new URL(page.url()).pathname} len=${await page.evaluate(() => history.length)} menu=${await page.evaluate(() => { const b = document.querySelector("[data-choose-language]"); return !!b && b.getBoundingClientRect().width > 0; }) ? "open" : "closed"}`);
  await page.goto(BASE + "/track-order", { waitUntil: "load" }); await wait(900); await note("start");
  const menu = page.locator('[data-qa-anchor="menu"]:visible').first();
  if (firstCloseWithBack) { await menu.click(); await wait(700); await page.goBack(); await wait(700); await note("menu, Back"); }
  await menu.click(); await wait(800);
  await page.locator("[data-choose-language]").click(); await wait(800);
  await page.locator('[data-language-switch="chooser"] button[lang="sw"]').click();
  await page.waitForURL(/\/sw\/track-order/, { timeout: 20000 }); await wait(1200); await note("switched");
  await page.goBack(); await wait(1500); await note("Back");
  await page.goBack(); await wait(1500); await note("Back again");
  console.log(`${firstCloseWithBack ? "menu closed with Back first" : "straight switch"} → ${steps.join(" | ")}`);
  await context.close();
}
await browser.close();
