// Desktop-unchanged guard for MOB-HOME-B. Server on :3005.
//   node docs/qa/MOB-HOME-B/desktop.mjs capture <label>      -> tmp-desktop/<label>/*.png
//   node docs/qa/MOB-HOME-B/desktop.mjs diff <labelA> <labelB> -> pixel counts, written to docs/qa/MOB-HOME-B/desktop-diff.json
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [cmd, a, b] = process.argv.slice(2);
const root = "tmp-desktop";
const SIZES = [[1280, 800], [1440, 900], [1920, 1080]];

if (cmd === "capture") {
  const dir = join(root, a);
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  for (const [width, height] of SIZES) for (const reduced of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference" });
    const page = await ctx.newPage();
    await page.goto("http://localhost:3005/", { waitUntil: "networkidle" });
    const gate = page.getByRole("button", { name: /Continue in English/i });
    if (await gate.count()) await gate.first().click().catch(() => {});
    await page.mouse.move(2, 2);
    await page.waitForTimeout(700);
    const stops = await page.evaluate(() => {
      const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78;
      const top = (sel) => document.querySelector(sel).getBoundingClientRect().top + scrollY;
      const h = (sel) => document.querySelector(sel).getBoundingClientRect().height;
      const surfexTravel = Math.max(0, h(".showroom-surfex") - innerHeight + nav);
      const extra = [["hero", 0], ["needs-top", top("#shop-by-need") - nav], ["needs-mid", top("#shop-by-need") - nav + h("#shop-by-need") * 0.5]];
      return [
        ...extra,
        ["shelf", top("#featured-products") - nav],
        ["surfex-0", top(".showroom-surfex") - nav + 2],
        ["surfex-50", top(".showroom-surfex") - nav + surfexTravel * 0.5],
        ["surfex-97", top(".showroom-surfex") - nav + surfexTravel * 0.97],
        ["ordering-top", top("#how-ordering-works") - nav],
        ["ordering-end", top("#how-ordering-works") + h("#how-ordering-works") - innerHeight],
        ["closing", top(".showroom-closing") - nav],
        ["footer", document.documentElement.scrollHeight - innerHeight],
      ];
    });
    for (const [name, y] of stops) {
      await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), Math.round(y));
      await page.waitForTimeout(name.startsWith("needs") ? 3500 : 1300);
      await page.screenshot({ path: join(dir, `${width}x${height}-${reduced ? "reduced" : "normal"}-${name}.png`), animations: "disabled" });
    }
    await ctx.close();
  }
  await browser.close();
  console.log("captured", readdirSync(dir).length);
} else {
  const files = readdirSync(join(root, a)).filter((f) => f.endsWith(".png"));
  const out = [];
  let total = 0;
  for (const f of files) {
    const [A, B] = await Promise.all([sharp(join(root, a, f)).raw().toBuffer({ resolveWithObject: true }), sharp(join(root, b, f)).raw().toBuffer({ resolveWithObject: true })]);
    let diff = 0;
    if (A.info.width !== B.info.width || A.info.height !== B.info.height) diff = -1;
    else for (let i = 0; i < A.data.length; i += A.info.channels) if (A.data[i] !== B.data[i] || A.data[i + 1] !== B.data[i + 1] || A.data[i + 2] !== B.data[i + 2]) diff++;
    out.push({ file: f, differingPixels: diff });
    total += Math.max(0, diff);
  }
  writeFileSync("docs/qa/MOB-HOME-B/desktop-diff.json", JSON.stringify({ a, b, files: out.length, totalDifferingPixels: total, out }, null, 2));
  console.log(`${out.length} screenshots compared, ${total} differing pixels`);
  for (const o of out.filter((x) => x.differingPixels !== 0)) console.log("DIFF", o.file, o.differingPixels);
}
