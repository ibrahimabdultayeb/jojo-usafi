// Laptop regression check: full-page captures at 1024/1440/1920 (mouse, no touch), and a
// pixel comparison between two capture sets. Local server only.
//   node laptop-diff.mjs capture <tag>
//   node laptop-diff.mjs compare <tagA> <tagB>
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const shots = path.resolve(here, "../shots");
const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const slugs = [
  "multix-multipurpose-detergent-lemon-fresh-5lt",   // 2 sizes, best seller
  "zaptic-antiseptic-250ml",                          // 3 sizes
  "simba-car-wash-shampoo-5lt",                       // 1 size
  "ozone-liquid-laundry-detergent-ocean-breeze-5lt",  // sold out, long name
  "flax-floor-disinfectant-pine-1lt",                 // low stock
];
const sizes = [[1024, 768], [1440, 900], [1920, 1080]];
const [mode, a, b] = process.argv.slice(2);

if (mode === "capture") {
  const out = path.join(shots, a);
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const only = (process.env.ONLY ?? "").split(",").filter(Boolean);
  for (const lang of ["en", "sw"]) for (const slug of slugs) for (const [width, height] of sizes) {
    if (only.length && !only.includes(`${slug}-${lang}-${width}`)) continue;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); } catch {} }, lang);
    const page = await ctx.newPage();
    await page.goto(`${base}${lang === "sw" ? "/sw" : ""}/product/${slug}`, { waitUntil: "networkidle" });
    // Fully started: no busy (pre-hydration) controls, every photo loaded.
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]') && [...document.images].every(i => i.complete), null, { timeout: 30000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const img of document.images) { img.loading = "eager"; }
      await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
      // The dev-mode indicator is not part of the page.
      document.querySelector("nextjs-portal")?.remove();
    });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(400);
    await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 30000 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.waitForTimeout(800);
    // A product page is always taller than the screen; a screen-sized page means a passing lock.
    await page.waitForFunction(() => document.documentElement.scrollHeight > innerHeight + 200 &&
      getComputedStyle(document.documentElement).overflowY !== "hidden" && getComputedStyle(document.body).overflowY !== "hidden", null, { timeout: 30000 });
    await page.screenshot({ path: path.join(out, `${slug}-${lang}-${width}.png`), fullPage: true, animations: "disabled", caret: "hide" });
    await ctx.close();
  }
  await browser.close();
  console.log("captured", a);
} else if (mode === "compare") {
  const files = readdirSync(path.join(shots, a)).filter(f => f.endsWith(".png"));
  const diffDir = path.join(shots, `diff-${a}-${b}`);
  mkdirSync(diffDir, { recursive: true });
  let worst = 0;
  for (const f of files) {
    const pb = path.join(shots, b, f);
    if (!existsSync(pb)) { console.log(`${f}: missing in ${b}`); worst = Infinity; continue; }
    const [ia, ib] = await Promise.all([path.join(shots, a, f), pb].map(p => sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
    if (ia.info.width !== ib.info.width || ia.info.height !== ib.info.height) {
      console.log(`${f}: SIZE ${ia.info.width}x${ia.info.height} vs ${ib.info.width}x${ib.info.height}`);
      worst = Infinity;
      continue;
    }
    let diff = 0;
    const mark = Buffer.from(ib.data);
    for (let i = 0; i < ia.data.length; i += 4) {
      const d = Math.abs(ia.data[i] - ib.data[i]) + Math.abs(ia.data[i + 1] - ib.data[i + 1]) + Math.abs(ia.data[i + 2] - ib.data[i + 2]);
      if (d > 24) { diff++; mark[i] = 255; mark[i + 1] = 0; mark[i + 2] = 0; }
    }
    worst = Math.max(worst, diff);
    console.log(`${f}: ${diff} px differ`);
    if (diff) await sharp(mark, { raw: { width: ib.info.width, height: ib.info.height, channels: 4 } }).png().toFile(path.join(diffDir, f));
  }
  console.log(worst === 0 ? "ALL IDENTICAL" : `max differing pixels: ${worst}`);
}
