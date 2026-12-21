// LOCAL STACK ONLY. JOURNEY-CALM: opens every new "How this is counted" fold on Website Journey
// (as the Owner, English and Kiswahili, phone and wide screens), checks the rules show inside the
// card, that the page never scrolls sideways and that it closes again, and saves a picture of each
// opened fold. Same app, stack and test data as shots.mjs (removed again at the end).
//
//   . ./tmp/s15run/Use-S15Supabase.ps1
//   node docs/qa/JOURNEY-CALM/open.mjs
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LOGINS, PASSWORD, setupFixture } from "./fixture.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.PROOF_BASE ?? "http://127.0.0.1:3187";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw new Error("BLOCKED: local app only");
const JOURNEY = base + "/admin/more/analytics/website-journey?range=today";
const dir = join(here, "open");
mkdirSync(dir, { recursive: true });
/** Section id and how many rules its fold lists. */
const FOLDS = { campaigns: 2, funnel: 4, exits: 2, abandoned: 4 };
const RUNS = [["en", 390], ["sw", 390], ["en", 1440], ["sw", 2560]];
const results = { base, checks: [], pageErrors: [] };
const check = (name, ok, detail) => { results.checks.push({ name, ok: Boolean(ok), detail }); console.log((ok ? "PASS " : "FAIL ") + name); };

const fixture = await setupFixture();
const browser = await chromium.launch();
try {
  for (const [lang, width] of RUNS) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : width === 2560 ? 1440 : 1000 },
      deviceScaleFactor: width === 390 ? 2 : 1, isMobile: width === 390, hasTouch: width === 390 });
    context.on("page", page => page.on("pageerror", error => results.pageErrors.push(String(error).slice(0, 300))));
    await context.addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
    const page = await context.newPage();
    await page.goto(base + "/admin/sign-in", { waitUntil: "load" });
    await page.locator("#email").fill(LOGINS.owner);
    await page.locator("#password").fill(PASSWORD);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(url => !url.pathname.startsWith("/admin/sign-in"), { timeout: 30000 });
    await page.goto(JOURNEY, { waitUntil: "load" });
    await page.locator("#split").waitFor({ timeout: 30000 });
    await page.waitForTimeout(2800);
    for (const [id, rules] of Object.entries(FOLDS)) {
      const where = `${lang}-${width} ${id}`;
      const section = page.locator(`section#${id}`);
      const toggle = section.locator("[data-how-toggle]");
      await toggle.scrollIntoViewIfNeeded();
      // A phone gets a tap; a wide screen a click.
      if (width === 390) await toggle.tap(); else await toggle.click();
      await page.waitForTimeout(400);
      const state = await section.evaluate(el => {
        const box = el.getBoundingClientRect();
        const items = [...el.querySelectorAll("[data-how-body] li")];
        return {
          open: el.querySelector("[data-how]").open,
          shown: items.filter(li => li.checkVisibility()).length,
          inside: items.every(li => { const r = li.getBoundingClientRect(); return r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.bottom <= box.bottom + 0.5; }),
          // No unfilled template ({sessions}, {orders}) reaches the reader.
          filled: items.every(li => !/[{}]/.test(li.textContent)),
          sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        };
      });
      check(`${where}: the fold opens with all ${rules} rules inside the card, filled in, no sideways scroll`,
        state.open && state.shown === rules && state.inside && state.filled && !state.sideways, state);
      await page.mouse.move(0, 0);
      if (id === "abandoned" || id === "funnel") await section.screenshot({ path: join(dir, `${lang}-${width}-${id}.jpg`), type: "jpeg", quality: 62 });
      if (width === 390) await toggle.tap(); else await toggle.click();
      await page.waitForTimeout(300);
      check(`${where}: it closes again`, !(await section.locator("[data-how]").evaluate(d => d.open)));
    }
    // Keyboard: a focused fold opens with Enter.
    if (width === 1440) {
      const toggle = page.locator("section#exits [data-how-toggle]");
      await toggle.focus();
      await page.keyboard.press("Enter");
      check(`${lang}-${width}: Enter opens a fold from the keyboard`, await page.locator("section#exits [data-how]").evaluate(d => d.open));
    }
    await context.close();
  }
  results.passed = results.checks.every(c => c.ok) && !results.pageErrors.length;
} finally {
  fixture.cleanup();
  results.cleanedUp = fixture.cleanedUp();
  console.log(results.cleanedUp ? "cleaned up: 0 test visits or orders remain; stock, price and settings restored" : "CLEANUP INCOMPLETE");
  writeFileSync(join(here, "open.json"), JSON.stringify(results, null, 2) + "\n");
  await browser.close();
}
console.log(`${results.checks.filter(c => c.ok).length}/${results.checks.length} passed, ${results.pageErrors.length} page errors`);
