// Screenshots of the local product page. Local server only (127.0.0.1:3403).
// Usage: node site-shots.mjs <out-subfolder> [slug,slug] [en,sw]
//   SIZES=390x844,820x1180  FULL=1 (also full-page)  REDUCE=1 (reduced motion)
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const out = path.resolve(here, "../shots", process.argv[2] ?? "site");
mkdirSync(out, { recursive: true });
const slugs = (process.argv[3] ?? "multix-multipurpose-detergent-lemon-fresh-5lt").split(",");
const langs = (process.argv[4] ?? "en").split(",");
const sizes = (process.env.SIZES ?? "390x844").split(",").map(s => s.split("x").map(Number));

const browser = await chromium.launch();
const errors = [];
try {
  for (const lang of langs) for (const slug of slugs) for (const [width, height] of sizes) {
    const touch = width < 1024;
    const ctx = await browser.newContext({
      viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1,
      reducedMotion: process.env.REDUCE ? "reduce" : "no-preference",
    });
    // Skip the first-visit language pop-up; keep the chosen language.
    await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); } catch {} }, lang);
    // BLOCK=<text in a photo address>: that photo fails to load (the missing-photo state).
    if (process.env.BLOCK) await ctx.route(url => url.href.includes(process.env.BLOCK), route => route.abort());
    const page = await ctx.newPage();
    page.on("pageerror", e => errors.push(`${slug} ${width}: ${e.message}`));
    await page.goto(`${base}${lang === "sw" ? "/sw" : ""}/product/${slug}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const name = `${slug}-${lang}-${width}x${height}`;
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    if (process.env.FULL) await page.screenshot({ path: path.join(out, `${name}-full.png`), fullPage: true });
    await ctx.close();
  }
} finally { await browser.close(); }
if (errors.length) console.log("PAGE ERRORS:\n" + errors.join("\n"));
console.log("site shots ->", out);
