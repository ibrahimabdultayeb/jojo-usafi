// OWNER-R2-C: "Why Jojo" removed. Server on :3005.   node docs/qa/OWNER-R2-A/why.mjs <before|after> <frames|recheck>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [label = "after", mode = "frames"] = process.argv.slice(2);
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (tag, name, value, ok = true) => { results.push({ tag, name, value, ok }); console.log(ok ? "ok  " : "FAIL", tag, name, JSON.stringify(value)); };
const browser = await chromium.launch();
for (const locale of ["en", "sw"]) for (const [width, height] of [[390, 844], [1440, 900]]) {
  const tag = `${width}x${height}-${locale}`;
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.mouse.move(2, 2);
  await page.waitForTimeout(500);
  const info = await page.evaluate(() => {
    const text = document.body.innerText;
    const surfex = document.querySelector(".showroom-surfex").getBoundingClientRect();
    const order = document.querySelector("#how-ordering-works").getBoundingClientRect();
    return { whySection: document.querySelectorAll(".showroom-why").length, whyText: /WHY JOJO|Why Jojo|Ordering The Way|Stock-Checked Before Dispatch|Namna Dar|Tunakagua Bidhaa/i.test(text), anchors: [...document.querySelectorAll("a")].filter((a) => /why/i.test(a.getAttribute("href") ?? "")).length, gap: Math.round(order.top - surfex.bottom), overflow: document.documentElement.scrollWidth - innerWidth };
  });
  if (label === "before") note(tag, "BEFORE (current main)", info, true);
  else note(tag, "Why Jojo gone; Surfex flows straight into How Ordering Works (no gap); no anchors; no overflow", info, info.whySection === 0 && !info.whyText && info.anchors === 0 && info.gap === 0 && info.overflow <= 0);
  if (mode === "frames" && (locale === "en" || width === 1440)) {
    const y = await page.evaluate(() => { const s = document.querySelector(".showroom-surfex").getBoundingClientRect(); return s.bottom + scrollY - innerHeight * 0.55; });
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(900);
    const path = join(frames, `why-${label}-${tag}.jpg`);
    for (const q of [60, 45, 32]) { await page.screenshot({ path, type: "jpeg", quality: q }); if (statSync(path).size < 150 * 1024) break; }
  }
  note(tag, "no console errors", errors, errors.length === 0);
  await page.context().close();
}
writeFileSync(join(here, `results-why-${label}-${mode}.json`), JSON.stringify({ results }, null, 2));
await browser.close();
console.log(`\n${results.length} checks, ${results.filter((r) => !r.ok).length} failed`);
