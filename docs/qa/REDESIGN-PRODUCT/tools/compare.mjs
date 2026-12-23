// Mockup (left) and the real page (right), same size, one image per size.
// The mockup's Multix Lemon Fresh (ep01-a, 5LT) against the site's same product and size.
// Usage: node compare.mjs <out-name> [en|sw]   SIZES=390x844,...  FULL=1 for whole pages
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const mockup = pathToFileURL(path.resolve(here, "../../../design/mobile-redesign/index.html")).href;
const [name = "compare", lang = "en"] = process.argv.slice(2);
const out = path.resolve(here, "../shots", name);
mkdirSync(out, { recursive: true });
const sizes = (process.env.SIZES ?? "320x568,390x844,430x932,844x390,768x1024,820x1180,1023x768").split(",").map(s => s.split("x").map(Number));
const full = !!process.env.FULL;

const browser = await chromium.launch();
async function shot(url, width, height, init) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await ctx.addInitScript(init, lang);
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelector("nextjs-portal")?.remove());
  await page.waitForTimeout(500);
  const buf = await page.screenshot({ fullPage: full });
  await ctx.close();
  return buf;
}
const label = (text, width) => Buffer.from(`<svg width="${width}" height="28" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0a1b3d"/><text x="10" y="19" font-family="Arial" font-size="14" font-weight="700" fill="#fff">${text}</text></svg>`);
try {
  for (const [width, height] of sizes) {
    const a = await shot(`${mockup}?app#/p/ep01-a`, width, height, l => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], reduce: true })));
    const b = await shot(`${base}${lang === "sw" ? "/sw" : ""}/product/multix-multipurpose-detergent-lemon-fresh-5lt`, width, height,
      l => { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
    const [ma, mb] = await Promise.all([sharp(a).metadata(), sharp(b).metadata()]);
    const h = Math.max(ma.height, mb.height) + 28, gap = 16;
    await sharp({ create: { width: width * 2 + gap, height: h, channels: 3, background: "#ffffff" } })
      .composite([
        { input: label(`Mockup ${width}x${height}`, width), left: 0, top: 0 },
        { input: label(`Real page ${width}x${height} (${lang.toUpperCase()})`, width), left: width + gap, top: 0 },
        { input: a, left: 0, top: 28 },
        { input: b, left: width + gap, top: 28 },
      ])
      .png().toFile(path.join(out, `compare-${lang}-${width}x${height}.png`));
  }
} finally { await browser.close(); }
console.log("compare ->", out);
