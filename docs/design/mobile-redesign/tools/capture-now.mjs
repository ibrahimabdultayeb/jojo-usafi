/**
 * Captures TODAY'S site for the "Now" view where the 22 Dec audit has no
 * screenshot (1180x820 in both languages; Kiswahili at 360x800 and 820x1180).
 * Same method as the audit gallery: touch emulation, first screen at 2x, full
 * page at 1x after a slow scroll so scroll-revealed content is really there.
 *
 *   BASE_URL=http://localhost:3401 node docs/design/mobile-redesign/tools/capture-now.mjs
 * Local build only.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://localhost:3401";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE)) throw new Error("Local server only: " + BASE);
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, "../now");
fs.mkdirSync(out, { recursive: true });
const seed = JSON.stringify([{ sku: "EP01-A02", quantity: 1 }, { sku: "EP05-A03", quantity: 2 }, { sku: "EP09-A07", quantity: 3 }]);
const JOBS = [["1180x820", "en"], ["1180x820", "sw"], ["360x800", "sw"], ["820x1180", "sw"]];
const SCREENS = [
  ["home", "/", true], ["shop", "/shop", true], ["product", "/product/multix-multipurpose-detergent-lemon-fresh-5lt", true],
  ["search", "/", false, "search"], ["menu", "/", false, "menu"], ["drawer", "/product/multix-multipurpose-detergent-lemon-fresh-5lt", false, "drawer", true],
  ["cart", "/cart", true, null, true], ["checkout", "/checkout", true, null, true], ["track", "/track-order", true], ["contact", "/contact", true],
];
const browser = await chromium.launch();
for (const [dev, lang] of JOBS) {
  const [w, h] = dev.split("x").map(Number);
  for (const [key, p, full, action, cart] of SCREENS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: w >= 700 ? devices["iPad Pro 11"].userAgent : devices["iPhone 14 Pro"].userAgent });
    await ctx.addInitScript(([l, c]) => { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); if (c) localStorage.setItem("jojo-usafi.cart.v1", c); else localStorage.removeItem("jojo-usafi.cart.v1"); }, [lang, cart ? seed : null]);
    const page = await ctx.newPage();
    await page.goto(BASE + (lang === "sw" ? "/sw" + (p === "/" ? "" : p) : p), { waitUntil: "load" });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(1400);
    if (action === "search") { const t = page.locator('[data-qa-anchor="search-toggle"]'); if (await t.isVisible().catch(() => false)) await t.tap(); else await page.locator(".search-pill input").first().tap(); await page.waitForTimeout(1000); }
    if (action === "menu") { await page.locator('[data-qa-anchor="menu"]').first().tap(); await page.waitForTimeout(1500); }
    if (action === "drawer") { await page.locator('[data-qa-anchor="cart"]').first().tap(); await page.waitForTimeout(1200); }
    await sharp(await page.screenshot()).resize({ width: Math.min(w * 2, 1400) }).jpeg({ quality: 74, mozjpeg: true }).toFile(path.join(out, `${dev}_${lang}_${key}.jpg`));
    if (full) {
      await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(innerHeight * .45)) { scrollTo({ top: y, behavior: "instant" }); await new Promise(r => setTimeout(r, 150)); } scrollTo({ top: 0, behavior: "instant" }); });
      await page.waitForTimeout(1000);
      await sharp(await page.screenshot({ fullPage: true, scale: "css" }), { limitInputPixels: false }).jpeg({ quality: 64, mozjpeg: true }).toFile(path.join(out, `${dev}_${lang}_${key}.full.jpg`));
    }
    console.log(dev, lang, key);
    await ctx.close();
  }
}
await browser.close();
