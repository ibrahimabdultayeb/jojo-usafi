// MOB-UX-R3-FLOW-A laptop controls the R2 parity script does not cover. LOCAL ONLY.
//   node docs/qa/MOB-UX-R3-FLOW-A/laptop-extra.mjs <candidate port> <baseline port>
// Track Order (empty form and a failed lookup) and Home with CSS/WAAPI motion
// disabled, at 1280x800, 1440x900, 1920x1080 EN and 1440x900 SW, DPR 1.
// Each case is captured twice per build: "cross" counts RGB pixels that differ
// between builds; oldRepeat/newRepeat count pixels that move within one build.
// The only server call besides page loads is one Track lookup for a made-up order (a read).
import { chromium } from "playwright";
import sharp from "sharp";

const [candidate, baseline] = process.argv.slice(2);
const ports = [baseline, candidate];
const sizes = [[1280, 800, "en"], [1440, 900, "en"], [1920, 1080, "en"], [1440, 900, "sw"]];
const still = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}";
const browser = await chromium.launch();
let failed = false;

async function open(port, width, height, path, lang) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  await page.goto(`http://127.0.0.1:${port}${lang === "sw" ? "/sw" : ""}${path}`);
  await page.waitForSelector("h1");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(850);
  await page.keyboard.press("Escape");
  await page.addStyleTag({ content: still });
  await page.waitForTimeout(600);
  return page;
}
const shot = (page) => page.screenshot({ fullPage: true, animations: "disabled" });
async function count(a, b) {
  const [x, y] = await Promise.all([a, b].map(p => sharp(p).removeAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (x.info.width !== y.info.width || x.info.height !== y.info.height) return `geometry ${x.info.width}x${x.info.height} vs ${y.info.width}x${y.info.height}`;
  let n = 0;
  for (let i = 0; i < x.data.length; i += 3) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2]) n++;
  return n;
}

for (const [width, height, lang] of sizes) for (const [name, path] of [["home", "/"], ["track", "/track-order"], ["track-error", "/track-order"]]) {
  if (lang === "sw" && name === "track-error") continue;
  const pages = await Promise.all(ports.map(port => open(port, width, height, path, lang)));
  if (name === "track-error") {
    for (const page of pages) {
      await page.locator("#order-number").fill("JU-999999");
      await page.locator("#phone").fill("0712884210");
      await page.locator('form button[type="submit"]').click();
      await page.waitForSelector("#track-error");
      await page.locator("#order-number").evaluate(el => el.blur());
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(600);
    }
  }
  const first = await Promise.all(pages.map(shot));
  await new Promise(r => setTimeout(r, 650));
  const second = await Promise.all(pages.map(shot));
  const result = { id: `${width}-${lang}-${name}`, cross: await count(first[0], first[1]),
    oldRepeat: await count(first[0], second[0]), newRepeat: await count(first[1], second[1]) };
  console.log(JSON.stringify(result));
  if (result.cross !== 0) failed = true;
  await Promise.all(pages.map(p => p.close()));
}
await browser.close();
if (failed) process.exitCode = 2;
