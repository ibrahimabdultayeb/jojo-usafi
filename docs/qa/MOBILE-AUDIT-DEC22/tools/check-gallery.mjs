/**
 * Sanity check for gallery/index.html opened straight from disk:
 * every screen and device choice renders frames, and no image is broken.
 *
 *   node docs/qa/MOBILE-AUDIT-DEC22/tools/check-gallery.mjs [screenshot-folder]
 */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const page_url = pathToFileURL(path.resolve(here, "../gallery/index.html")).href;
const shotDir = process.argv[2];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(page_url);
const problems = [];

async function loadAll() {
  await page.evaluate(() => document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }));
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 20000 }).catch(() => {});
  return page.evaluate(() => ({
    frames: document.querySelectorAll("#grid figure").length,
    broken: [...document.images].filter(i => !i.naturalWidth).map(i => i.getAttribute("src")),
    missing: document.querySelectorAll(".missing").length,
    fullLinks: [...document.querySelectorAll('#grid a[href^="full/"]')].map(a => a.getAttribute("href")),
  }));
}

for (const mode of ["screen", "device"]) {
  await page.click(`[data-mode="${mode}"]`);
  const picks = await page.$$eval("#picks button", b => b.map(x => x.textContent));
  for (let i = 0; i < picks.length; i++) {
    await page.locator("#picks button").nth(i).click();
    const r = await loadAll();
    console.log(`${mode.padEnd(6)} ${picks[i].padEnd(28)} frames ${r.frames}  full-page links ${r.fullLinks.length / 2}  broken ${r.broken.length}  missing ${r.missing}`);
    if (r.broken.length || r.missing || !r.frames) problems.push(`${mode} ${picks[i]}: ${r.broken.join(", ")}`);
    for (const href of r.fullLinks) {
      const ok = await page.evaluate(src => new Promise(res => { const im = new Image(); im.onload = () => res(true); im.onerror = () => res(false); im.src = src; }), href);
      if (!ok) problems.push(`broken full-page link ${href}`);
    }
    if (shotDir && i === 0) await page.screenshot({ path: path.join(shotDir, `gallery-${mode}.jpg`), type: "jpeg", quality: 70 });
  }
}
await browser.close();
console.log(problems.length ? "PROBLEMS:\n" + [...new Set(problems)].join("\n") : "Gallery OK: every choice renders, no broken images or links.");
