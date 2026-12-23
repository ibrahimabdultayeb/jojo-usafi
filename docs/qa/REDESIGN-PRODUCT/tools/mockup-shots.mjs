// Screenshots of the APPROVED mockup's product page (offline file, no server).
// Usage: node docs/qa/REDESIGN-PRODUCT/tools/mockup-shots.mjs [family-id] [lang]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const index = pathToFileURL(path.resolve(here, "../../../design/mobile-redesign/index.html")).href;
const out = path.resolve(here, "../shots/mockup");
mkdirSync(out, { recursive: true });
const fam = process.argv[2] ?? "ep01-a";
const lang = process.argv[3] ?? "en";
const sizes = (process.env.SIZES ?? "320x568,360x800,390x844,430x932,844x390,768x1024,820x1180,1023x768").split(",").map(s => s.split("x").map(Number));

const browser = await chromium.launch();
try {
  for (const [width, height] of sizes) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1024, isMobile: width < 1024, deviceScaleFactor: 1 });
    await ctx.addInitScript(l => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], reduce: true })), lang);
    const page = await ctx.newPage();
    await page.goto(`${index}?app#/p/${fam}`);
    await page.waitForTimeout(700);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(out, `${fam}-${lang}-${width}x${height}.png`) });
    await page.screenshot({ path: path.join(out, `${fam}-${lang}-${width}x${height}-full.png`), fullPage: true });
    await ctx.close();
  }
} finally { await browser.close(); }
console.log("mockup shots ->", out);
