/**
 * Checks docs/content/SW-REVIEW-SHOPPER.html as a reviewer would use it (no server needed):
 * on phones (360 and 390px) nothing runs off the side, every phrase and picture is there, an
 * answer typed in a box survives a reload and is copied by "Copy my answers"; printed on A4 the
 * buttons are hidden. Saves screenshots to the folder given (default: the system temp folder).
 *
 *   node docs/content/sw-review/check-shopper-page.mjs [outDir]
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { PLACES, QUESTIONS } from "./shopper.mjs";

const file = path.join(process.cwd(), "docs", "content", "SW-REVIEW-SHOPPER.html");
const out = process.argv[2] ?? path.join(os.tmpdir(), "jojo-sw-review-shopper");
fs.mkdirSync(out, { recursive: true });
const phrases = PLACES.reduce((sum, place) => sum + place.rows.length, 0);
const browser = await chromium.launch();
try {
  for (const width of [360, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await context.route("**/*", route => route.request().url().startsWith("file:") ? route.continue() : route.abort());
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(file).href);
    const facts = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      phrases: document.querySelectorAll("article.phrase").length,
      questions: document.querySelectorAll(".q textarea").length,
      images: [...document.images].map(img => img.complete && img.naturalWidth > 0),
      wide: [...document.querySelectorAll("main *")].filter(el => el.getBoundingClientRect().right > innerWidth + .5).map(el => el.tagName).slice(0, 5),
      braces: /\{\w+\}/.test(document.body.innerText),
    }));
    assert.equal(facts.overflow, 0, `nothing runs off the side at ${width}px: ${facts.wide}`);
    assert.equal(facts.phrases, phrases);
    assert.equal(facts.questions, QUESTIONS.length);
    assert.ok(facts.images.length >= 1 && facts.images.every(Boolean), "every picture loads");
    assert.ok(!facts.braces, "no raw {placeholder} is shown");
    await page.screenshot({ path: path.join(out, `phone-${width}-top.png`) });
    await page.locator("#p1").scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(out, `phone-${width}-first-phrase.png`) });

    // An answer is kept on the phone and copied.
    await page.locator('[data-answer="1"]').fill("Bado 3 tu");
    await page.locator('[data-ok="2"]').check();
    const stored = await page.evaluate(() => localStorage.getItem("jojo-sw-review-shopper-v1"));
    assert.ok(/"ok:2":true/.test(stored ?? ""), `the tick is saved: ${stored}`);
    await page.reload();
    assert.equal(await page.locator('[data-answer="1"]').inputValue(), "Bado 3 tu", "answers survive a reload");
    assert.ok(await page.locator('[data-ok="2"]').isChecked());
    await page.locator("#copy").click();
    await page.waitForFunction(() => document.getElementById("copied").textContent.trim() !== "");
    const copied = await page.locator("#copied").textContent();
    const text = await page.evaluate(async () => {
      const box = document.getElementById("all");
      return box.value || (await navigator.clipboard.readText().catch(() => ""));
    });
    assert.ok(/Copied|Select/.test(copied), copied);
    if (text) assert.ok(text.includes("#1: Bado 3 tu") && text.includes("#2: OK"), text);
    assert.deepEqual(errors, []);
    console.log(`${width}px: ${facts.phrases} phrases, ${facts.questions} questions, ${facts.images.length} pictures, no sideways overflow; answers kept and copied (${copied.trim()})`);
    await context.close();
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(pathToFileURL(file).href);
  await page.emulateMedia({ media: "print" });
  assert.equal(await page.locator("#copy").isVisible(), false, "no buttons on paper");
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  fs.writeFileSync(path.join(out, "print-a4.pdf"), pdf);
  console.log(`print: A4, ${Math.round(pdf.length / 1024)} KB, buttons hidden. Screenshots and PDF in ${out}`);
  await context.close();
} finally {
  await browser.close();
}
