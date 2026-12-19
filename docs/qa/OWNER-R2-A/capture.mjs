// OWNER-R2-A evidence. Server on http://localhost:3005.
//   node docs/qa/OWNER-R2-A/capture.mjs <before|after> <frames|recheck>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = "http://localhost:3005";
const [label = "after", mode = "frames"] = process.argv.slice(2);
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (tag, name, value, ok = true) => { results.push({ tag, name, value, ok }); console.log(ok ? "ok  " : "FAIL", tag, name, JSON.stringify(value)); };
const VIEWPORTS = [[390, 844], [768, 1024], [1440, 900], [1920, 1080]];

async function jpeg(page, name, clip) {
  const path = join(frames, name + ".jpg");
  for (const quality of [60, 45, 32, 24]) { await page.screenshot({ path, type: "jpeg", quality, clip }); if (statSync(path).size < 150 * 1024) return; }
}
const settle = (page, ms = 700) => page.waitForTimeout(ms);
const rectOf = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; }, sel);

const browser = await chromium.launch();

async function run([width, height], locale, save) {
  const tag = `${width}x${height}-${locale}`;
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
  await page.goto(base + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await settle(page, 500);

  /* ----------------------------------------------------------- shelf */
  await page.locator("#featured-products").scrollIntoViewIfNeeded();
  await settle(page, 1200);
  const shelfTop = await page.evaluate(() => { const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78; return document.querySelector("#featured-products").getBoundingClientRect().top + scrollY - nav - 10; });
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), shelfTop);
  await settle(page);
  const shelfBox = await rectOf(page, "#featured-products");
  const clip = { x: 0, y: Math.max(0, shelfBox.y), width, height: Math.min(height - Math.max(0, shelfBox.y), shelfBox.h) };
  const railInfo = () => page.evaluate(() => {
    const r = document.querySelector(".showroom-shelf-rail");
    const bar = document.querySelector(".showroom-shelf-bar");
    const thumb = document.querySelector(".showroom-shelf-thumb");
    const tr = thumb?.getBoundingClientRect(), br = bar?.getBoundingClientRect();
    return { scrollLeft: Math.round(r.scrollLeft), max: r.scrollWidth - r.clientWidth, overflowX: getComputedStyle(r).overflowX, nativeBar: getComputedStyle(r).scrollbarWidth, pinned: !!document.querySelector(".showroom-shelf-pin, [data-pinned]"), barVisible: !!bar && !bar.hidden && br.height > 0, barH: br ? Math.round(br.height) : 0, thumbW: tr ? Math.round(tr.width) : 0, trackW: br ? Math.round(br.width) : 0, thumbLeft: tr ? Math.round(tr.left - br.left) : 0, thumbRightGap: tr ? Math.round(br.right - tr.right) : 0, thumbBg: thumb ? getComputedStyle(thumb).backgroundColor : null, trackBg: bar ? getComputedStyle(bar.querySelector(".showroom-shelf-track")).backgroundColor : null, thumbH: tr ? Math.round(tr.height) : 0, tabindex: r.getAttribute("tabindex"), ariaHidden: bar?.getAttribute("aria-hidden") };
  });
  await page.mouse.move(2, 2);
  await settle(page, 300);
  const start = await railInfo();
  if (label === "before") {
    note(tag, "BEFORE (live) shelf", { pinned: start.pinned, hasCustomBar: start.barVisible, nativeBar: start.nativeBar }, true);
    if (save) await jpeg(page, `before-shelf-${tag}`, clip);
  } else {
    note(tag, "shelf is a normal horizontal scroller, not pinned", { pinned: start.pinned, overflowX: start.overflowX, nativeBar: start.nativeBar }, !start.pinned && start.overflowX === "auto" && start.nativeBar === "none");
    note(tag, "custom bar visible, slim rounded track, brand-blue pill thumb", { h: start.barH, thumbH: start.thumbH, thumbW: start.thumbW, trackW: start.trackW, thumbBg: start.thumbBg, trackBg: start.trackBg }, start.barVisible && start.thumbH >= 8 && start.barH >= 20 && start.thumbBg === "rgb(43, 95, 174)" && start.trackBg === "rgb(232, 238, 246)");
    note(tag, "thumb width reflects visible share", { thumbW: start.thumbW, trackW: start.trackW, expected: Math.round(start.trackW * (start.trackW / (start.max + start.trackW))) }, start.thumbW > 40 && start.thumbW < start.trackW);
    note(tag, "decorative bar hidden from AT, shelf focusable", { ariaHidden: start.ariaHidden, tabindex: start.tabindex }, start.ariaHidden === "true" && start.tabindex === "0");
    note(tag, "at start thumb is at the left edge", start.thumbLeft, start.thumbLeft <= 1 && start.scrollLeft === 0);
    if (save) await jpeg(page, `after-shelf-${tag}-start`, clip);
    // shift-wheel / trackpad style horizontal wheel
    const railBox = await rectOf(page, ".showroom-shelf-rail");
    await page.mouse.move(railBox.x + railBox.w / 2, railBox.y + 100);
    await page.mouse.wheel(Math.round(start.max / 2), 0);
    await settle(page, 600);
    const mid = await railInfo();
    note(tag, "wheel scroll moves rail and thumb together", { scrollLeft: mid.scrollLeft, thumbLeft: mid.thumbLeft }, mid.scrollLeft > 0 && mid.thumbLeft > 0);
    const expectedMid = Math.round((mid.scrollLeft / mid.max) * (mid.trackW - mid.thumbW));
    note(tag, "thumb position is in sync with scrollLeft", { expectedMid, thumbLeft: mid.thumbLeft }, Math.abs(expectedMid - mid.thumbLeft) <= 2);
    if (save) await jpeg(page, `after-shelf-${tag}-middle`, clip);
    // drag the thumb to the far right
    const bar = await rectOf(page, ".showroom-shelf-bar");
    const th = await rectOf(page, ".showroom-shelf-thumb");
    await page.mouse.move(th.x + th.w / 2, th.y + th.h / 2);
    await page.mouse.down();
    await page.mouse.move(th.x + th.w / 2 + 40, th.y + th.h / 2, { steps: 4 });
    await page.mouse.move(bar.x + bar.w + 60, th.y + th.h / 2, { steps: 8 });
    await page.mouse.up();
    await settle(page, 500);
    const end = await railInfo();
    note(tag, "dragging the thumb scrolls to the end, thumb touches the right edge", { scrollLeft: end.scrollLeft, max: end.max, gap: end.thumbRightGap }, end.scrollLeft >= end.max - 2 && end.thumbRightGap <= 1);
    if (save) await jpeg(page, `after-shelf-${tag}-end`, clip);
    // click on the empty track near the left jumps there
    const bar2 = await rectOf(page, ".showroom-shelf-bar");
    const clickAt = end.thumbLeft / 2; // empty track to the left of the thumb
    await page.mouse.click(bar2.x + clickAt, bar2.y + bar2.h / 2);
    await settle(page, 900);
    const jumped = await railInfo();
    note(tag, "clicking the track jumps there", { before: end.scrollLeft, after: jumped.scrollLeft }, jumped.scrollLeft < end.scrollLeft - 40 && Math.abs(jumped.scrollLeft - Math.min(1, Math.max(0, (clickAt - end.thumbW / 2) / (end.trackW - end.thumbW))) * jumped.max) <= 0.06 * jumped.max + 2);
    // hover: soft glow, no lift
    const card = page.locator(".showroom-shelf-card").first();
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector(".showroom-shelf-rail").scrollTo({ left: 0, behavior: "instant" }));
    await settle(page, 400);
    const cb = await card.boundingBox();
    const rest = await card.evaluate((el) => ({ top: el.getBoundingClientRect().top, shadow: getComputedStyle(el).boxShadow, transform: getComputedStyle(el).transform }));
    await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 3);
    await settle(page, 500);
    const hov = await card.evaluate((el) => ({ top: el.getBoundingClientRect().top, shadow: getComputedStyle(el).boxShadow, transform: getComputedStyle(el).transform }));
    note(tag, "card hover: glow, no lift", { rest, hov }, rest.top === hov.top && hov.transform === "none" && /36, 99, 196/.test(hov.shadow) && hov.shadow !== rest.shadow);
    // keyboard scrolling of the focused shelf
    await page.evaluate(() => document.querySelector(".showroom-shelf-rail").scrollTo({ left: 0, behavior: "instant" }));
    await page.locator(".showroom-shelf-rail").focus();
    await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight");
    await settle(page, 500);
    const kb = await railInfo();
    note(tag, "arrow keys scroll the focused shelf and the bar follows", { scrollLeft: kb.scrollLeft, thumbLeft: kb.thumbLeft }, kb.scrollLeft > 0 && kb.thumbLeft > 0);
  }

  /* ----------------------------------------------------------- Surfex (pre-audit behaviour) */
  const sx = await page.evaluate(() => {
    const s = document.querySelector(".showroom-surfex");
    return { scrub: s.hasAttribute("data-scroll-video"), layout: !!s.querySelector(".showroom-surfex-layout"), newCopy: !!s.querySelector(".showroom-surfex-copy, .showroom-surfex-toggle, .showroom-surfex-frame"), controls: s.querySelector("video").controls, h2: s.querySelector("h2")?.textContent, body: s.querySelectorAll(".showroom-surfex-layout > div > p:not(.showroom-label)").length };
  });
  const wantScrub = width >= 900 && height >= 610;
  if (label === "after") note(tag, "Surfex is the pre-audit layout (two-column text + video, scroll-scrub only on wide screens, no expand/overlay)", sx, sx.layout && !sx.newCopy && sx.scrub === wantScrub && sx.controls === !wantScrub && sx.body === 2);
  else note(tag, "BEFORE (live) Surfex", sx, true);
  const sec = await page.evaluate(() => { const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78; const r = document.querySelector(".showroom-surfex").getBoundingClientRect(); return { top: r.top + scrollY - nav, height: r.height }; });
  for (const [name, f] of [["start", 0.02], ["middle", 0.5], ["end", 0.97]]) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), sec.top + f * Math.max(0, sec.height - height + 78));
    await settle(page, 1000);
    if (save) await jpeg(page, `${label}-surfex-${tag}-${name}`);
  }
  note(tag, "no horizontal page overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), (await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
  note(tag, "no console errors", errors, errors.length === 0);
  await context.close();
}

if (mode === "frames") {
  for (const vp of VIEWPORTS) await run(vp, "en", true);
  for (const vp of [[390, 844], [1440, 900]]) await run(vp, "sw", true);
} else {
  for (const locale of ["en", "sw"]) for (const vp of VIEWPORTS) await run(vp, locale, false);
}
writeFileSync(join(here, `results-${label}-${mode}.json`), JSON.stringify({ base, label, mode, results }, null, 2));
await browser.close();
console.log(`\n${results.length} checks, ${results.filter((r) => !r.ok).length} failed`);
