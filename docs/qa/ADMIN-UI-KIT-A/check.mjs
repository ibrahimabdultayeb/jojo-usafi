// ADMIN-UI W2-KIT-A checks. LOCAL ONLY: `npx next start -p 3013` + local Supabase,
// signed in as the disposable Owner from docs/qa/ADM-WEBSITE/seed-local-staff.mjs.
//   node docs/qa/ADMIN-UI-KIT-A/check.mjs
// No writes: the showcase switches simulate their save in the browser.
import { chromium } from "playwright";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = "http://127.0.0.1:3013";
const results = {};
const ok = (name, pass, detail) => { results[name] = { pass: !!pass, detail }; console.log((pass ? "ok   " : "FAIL ") + name + (detail !== undefined ? "  " + JSON.stringify(detail) : "")); };
const browser = await chromium.launch();

async function session({ width, height, reduce = false, phone = false }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone,
    reducedMotion: reduce ? "reduce" : "no-preference" });
  await context.addInitScript(() => {
    window.__rects = 0;
    const real = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function () { window.__rects++; return real.call(this); };
  });
  const page = await context.newPage();
  await page.goto(base + "/admin/sign-in");
  await page.locator('input[type="email"]').fill("proof.owner@example.test");
  await page.locator('input[type="password"]').fill("Local-Proof-2026-x!");
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/admin(?!\/sign-in)/, { timeout: 30000 });
  await page.goto(base + "/admin/kit", { waitUntil: "load" });
  await page.waitForSelector("[data-kit-showcase]");
  await page.waitForTimeout(800);
  return { context, page };
}
async function shot(page, name) {
  await page.addStyleTag({ content: ".admin-waves{display:none!important}" });
  await page.waitForTimeout(300);
  const png = await page.screenshot({ fullPage: true });
  const width = Math.min(page.viewportSize().width, 900);
  for (const q of [62, 48, 36, 26]) {
    const jpg = await sharp(png).resize({ width }).jpeg({ quality: q }).toBuffer();
    if (jpg.length < 150_000) { writeFileSync(join(here, name + ".jpg"), jpg); return Math.round(jpg.length / 1024); }
  }
  throw new Error("screenshot too large: " + name);
}
const strips = page => page.evaluate(() => document.getAnimations().filter(a => a.effect?.target?.classList?.contains("kit-counter__strip")).length);

/* ---------------------------------------------------------- guard + meta */
{
  const anon = await browser.newContext();
  const page = await anon.newPage();
  await page.goto(base + "/admin/kit");
  ok("signed-out visit is sent to sign-in", /\/admin\/sign-in/.test(page.url()), page.url().replace(base, ""));
  await anon.close();
}

/* --------------------------------------------------- 1440, motion on */
{
  const { context, page } = await session({ width: 1440, height: 900 });
  const robots = await page.locator('meta[name="robots"]').getAttribute("content");
  ok("noindex", /noindex/.test(robots ?? ""), robots);
  ok("not linked from the navigation", (await page.locator('a[href="/admin/kit"]').count()) === 0);

  // Counter: a change rolls; an equal-value re-render does not; no layout reads.
  await page.locator("[data-qa=kit-rerender]").click();
  await page.waitForTimeout(50);
  ok("equal-value re-render starts no counter animation", (await strips(page)) === 0, await strips(page));
  await page.evaluate(() => { window.__rects = 0; });
  await page.locator("[data-qa=kit-range]").click();
  await page.waitForTimeout(60);
  const rolling = await strips(page);
  const rects = await page.evaluate(() => window.__rects);
  ok("a value change rolls digits", rolling > 0, { rollingDigits: rolling });
  ok("range change: zero layout reads (getBoundingClientRect) on the whole page", rects === 0, { reads: rects });
  await page.waitForTimeout(700);
  const spoken = await page.locator("[data-qa=kit-glance-row] article").first().locator(".kit-sr").first().innerText();
  ok("settles on the final value (sr text)", spoken === "TSh 24.4M", spoken);
  ok("all rolls finished", (await strips(page)) === 0);
  await page.locator("[data-qa=kit-rerender]").click();
  await page.waitForTimeout(50);
  ok("second equal-value re-render: still nothing animates", (await strips(page)) === 0);

  // Equal heights across each tile row.
  for (const row of ["[data-qa=kit-glance-row]", "section[aria-labelledby=kit-states] .kit-stat-row"]) {
    const heights = await page.locator(row + " > article").evaluateAll(els => {
      const byTop = {}; for (const el of els) { const r = el.getBoundingClientRect(); (byTop[Math.round(r.top)] ??= []).push(Math.round(r.height)); }
      return Object.values(byTop);
    });
    ok("equal tile heights per visual row: " + row.slice(0, 30), heights.every(h => new Set(h).size === 1), heights);
  }

  // Hint opens and closes with Escape.
  const hint = page.locator("[data-qa=kit-glance-row] .kit-hint__button").first();
  await hint.click();
  ok("hint opens", (await hint.getAttribute("aria-expanded")) === "true");
  await page.keyboard.press("Escape");
  ok("hint closes with Escape", (await hint.getAttribute("aria-expanded")) === "false");

  // Switch: keyboard, pending, disabled, targets.
  const sw = page.locator("#kit-switch-compare");
  const before = await sw.getAttribute("aria-checked");
  await sw.focus();
  await page.keyboard.press("Space");
  await page.waitForTimeout(100);
  ok("Space starts a save (aria-busy) and keeps focus", (await sw.getAttribute("aria-busy")) === "true" && await sw.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Space");
  await page.waitForTimeout(1400);
  const afterSpace = await sw.getAttribute("aria-checked");
  ok("Space toggles exactly once (second press while pending ignored)", afterSpace !== before, { before, after: afterSpace });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1400);
  ok("Enter toggles back", (await sw.getAttribute("aria-checked")) === before);
  const disabled = page.getByRole("switch", { name: "Disabled, off" });
  await disabled.click({ force: true });
  ok("disabled switch ignores clicks", (await disabled.getAttribute("aria-checked")) === "false" && await disabled.isDisabled());
  const always = page.getByRole("switch", { name: "Pending (always)" });
  // (Playwright's isDisabled() counts aria-disabled, so check the real attribute and focus directly.)
  const pendingFocus = await always.evaluate(el => { el.focus(); return { native: el.hasAttribute("disabled"), focused: el === document.activeElement }; });
  const pendingChecked = await always.getAttribute("aria-checked");
  await page.keyboard.press("Space");
  ok("pending switch: aria-disabled + aria-busy, focusable, presses ignored",
    (await always.getAttribute("aria-disabled")) === "true" && (await always.getAttribute("aria-busy")) === "true" &&
    !pendingFocus.native && pendingFocus.focused && (await always.getAttribute("aria-checked")) === pendingChecked, pendingFocus);
  const box = await sw.boundingBox();
  ok("switch target ≥ 44 px at 1440", box.width >= 44 && box.height >= 44, box);
  ok("switch accessible name is its label", (await page.getByRole("switch", { name: "Compare with previous period" }).count()) === 1);

  // Chips: glyph hidden, contrast of text on chip ground.
  const chips = await page.locator(".kit-chip").evaluateAll(els => els.slice(0, 5).map(el => {
    const parse = c => c.match(/[\d.]+/g).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const s = getComputedStyle(el), fg = lum(parse(s.color)), bg = lum(parse(s.backgroundColor));
    return { tone: el.dataset.tone, ratio: +((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)).toFixed(2), glyphHidden: el.querySelector("svg").getAttribute("aria-hidden") === "true" };
  }));
  ok("chip text contrast ≥ 4.5:1 for all five tones, glyph aria-hidden", chips.every(c => c.ratio >= 4.5 && c.glyphHidden), chips);

  await page.locator("[data-qa=kit-range]").click(); await page.waitForTimeout(900);
  results.screens = { "kit-1440": await shot(page, "kit-1440") };
  await context.close();
}

/* ------------------------------------------------ 1440, reduced motion */
{
  const { context, page } = await session({ width: 1440, height: 900, reduce: true });
  await page.locator("[data-qa=kit-range]").click();
  await page.waitForTimeout(40);
  const spoken = await page.locator("[data-qa=kit-glance-row] article").first().locator(".kit-sr").first().innerText();
  ok("reduced motion: value changes at once, nothing rolls", (await strips(page)) === 0 && spoken === "TSh 24.4M", { spoken });
  await page.locator("[data-qa=kit-range]").click(); await page.waitForTimeout(300);
  results.screens["kit-1440-reduced"] = await shot(page, "kit-1440-reduced");
  await context.close();
}

/* ------------------------------------------------------ 390 and 2560 */
for (const [w, h, phone] of [[390, 844, true], [2560, 1440, false]]) for (const reduce of [false, true]) {
  const { context, page } = await session({ width: w, height: h, reduce, phone });
  if (w === 390 && !reduce) {
    const box = await page.locator("#kit-switch-compare").boundingBox();
    ok("switch target ≥ 48 px on a phone", box.height >= 48 && box.width >= 48, box);
    ok("no horizontal overflow at 390", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    const tiles = await page.locator("[data-qa=kit-glance-row] > article").evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().width)));
    ok("tiles stack full width at 390", tiles.every(t => t >= 300), tiles);
  }
  const name = `kit-${w}${reduce ? "-reduced" : ""}`;
  results.screens[name] = await shot(page, name);
  await context.close();
}

writeFileSync(join(here, "results.json"), JSON.stringify(results, null, 1));
await browser.close();
const failed = Object.entries(results).filter(([k, v]) => k !== "screens" && !v.pass);
console.log(failed.length ? `\n${failed.length} FAILED` : "\nall checks passed", JSON.stringify(results.screens));
if (failed.length) process.exitCode = 1;
