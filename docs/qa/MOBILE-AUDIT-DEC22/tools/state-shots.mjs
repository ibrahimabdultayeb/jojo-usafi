/**
 * Mid-scroll states that a first-screen capture cannot show (390x844, 2x).
 *   BASE_URL=http://localhost:3401 node docs/qa/MOBILE-AUDIT-DEC22/tools/state-shots.mjs
 * Writes ../evidence/state-*.jpg and prints the bar heights at that moment.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3401";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE_URL)) throw new Error("Local server only");
const here = path.dirname(fileURLToPath(import.meta.url));
const out = f => path.resolve(here, "../evidence", f);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
await context.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
const page = await context.newPage();
await page.goto(BASE_URL + "/shop", { waitUntil: "load" });
await page.waitForLoadState("networkidle").catch(() => {});
await page.waitForTimeout(1200);
// Scroll down like a thumb (several wheel steps), then a little back up: the dock returns.
for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 220); await page.waitForTimeout(120); }
await page.waitForTimeout(500);
for (let i = 0; i < 2; i++) { await page.mouse.wheel(0, -90); await page.waitForTimeout(150); }
await page.waitForTimeout(900);
const bars = await page.evaluate(() => [...document.querySelectorAll("header, .shop-bar, [data-qa='mobile-dock']")].map(el => {
  const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
  return { name: el.getAttribute("data-qa") || String(el.className).split(" ")[0] || el.tagName, top: Math.round(r.top), height: Math.round(r.height), shown: cs.display !== "none" && r.bottom > 0 && r.top < innerHeight };
}));
console.log(JSON.stringify(bars));
await sharp(await page.screenshot()).jpeg({ quality: 78, mozjpeg: true }).toFile(out("state-shop-browsing-390.jpg"));
await browser.close();
console.log("wrote state-shop-browsing-390.jpg");
