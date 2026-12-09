// UX-07: Product / Checkout / Track-order state screenshots (never clicks "place order").
// Track-order lookups are read-only. Usage: node docs/qa/UX-07/states.mjs  (server on :3017)
// Env: UX07_OUT=tmp  UX07_WIDTHS=390,1440  UX07_LOCALES=en,sw
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, process.env.UX07_OUT ?? "tmp"); mkdirSync(OUT, { recursive: true });
const BASE = "http://localhost:3017";
const WIDTHS = (process.env.UX07_WIDTHS ?? "390,1440").split(",").map(Number), LOCALES = (process.env.UX07_LOCALES ?? "en").split(",");
const H = { 360: 780, 390: 844, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 };
const SLUG = "multix-multipurpose-detergent-lemon-fresh-750ml";
const pre = (l) => (l === "sw" ? "/sw" : "");
const b = await chromium.launch();
async function shot(page, name, full = true) { await page.waitForTimeout(500); writeFileSync(join(OUT, name + ".jpg"), await sharp(await page.screenshot({ fullPage: full })).jpeg({ quality: 70, mozjpeg: true }).toBuffer()); }
for (const loc of LOCALES) for (const w of WIDTHS) {
  const ctx = await b.newContext({ viewport: { width: w, height: H[w] } }); await ctx.addInitScript((l) => localStorage.setItem("jojo-usafi.locale.v1", l), loc);
  const p = await ctx.newPage(); const tag = `${loc}-${w}`;
  await p.goto(`${BASE}${pre(loc)}/product/${SLUG}`, { waitUntil: "networkidle" }); await shot(p, `product-${tag}`);
  await p.getByRole("button", { name: /add to cart|weka kikapuni/i }).first().click({ timeout: 20000 }).catch(() => {}); await p.waitForTimeout(900);
  if (await p.locator("dialog.slide-over[open]").count()) { await p.keyboard.press("Escape"); await p.waitForTimeout(600); }
  await p.goto(`${BASE}${pre(loc)}/checkout`, { waitUntil: "networkidle" }); await p.waitForTimeout(800); await shot(p, `checkout-${tag}`);
  // Touch fields so any invalid styling shows, without submitting.
  await p.locator("#fullName").fill("A"); await p.locator("#phone").fill("123"); await p.locator("#phone").blur(); await shot(p, `checkout-invalid-${tag}`);
  await p.locator("#fullName").fill("Amina Test"); await p.locator("#phone").fill("0712345678");
  await ctx.close();
  const c2 = await b.newContext({ viewport: { width: w, height: H[w] } }); await c2.addInitScript((l) => localStorage.setItem("jojo-usafi.locale.v1", l), loc);
  const t = await c2.newPage(); await t.goto(`${BASE}${pre(loc)}/track-order`, { waitUntil: "networkidle" }); await shot(t, `track-empty-${tag}`);
  const inputs = t.locator("form input"); await inputs.nth(0).fill("JU-1"); await inputs.nth(1).fill("12"); await t.locator("form button[type=submit]").click(); await t.waitForTimeout(1500); await shot(t, `track-invalid-${tag}`);
  await inputs.nth(0).fill("JU-99999"); await inputs.nth(1).fill("0712345678"); await t.locator("form button[type=submit]").click(); await t.waitForTimeout(2500); await shot(t, `track-unknown-${tag}`);
  await c2.close(); console.log("done", tag);
}
await b.close();
