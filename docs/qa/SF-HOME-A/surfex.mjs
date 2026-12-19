// Item 27 on every viewport. Server on http://localhost:3005.
//   node docs/qa/SF-HOME-A/surfex.mjs <frames|recheck>
import { chromium } from "playwright";
import { mkdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const base = "http://localhost:3005";
const mode = process.argv[2] ?? "frames";
const frames = join(here, "frames");
mkdirSync(frames, { recursive: true });
const results = [];
const note = (tag, name, value, ok = true) => { results.push({ item: 27, tag, name, value, ok }); console.log(ok ? "ok  " : "FAIL", tag, name, JSON.stringify(value)); };

const VIEWPORTS = [[390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 800], [1440, 900], [1440, 1200], [1920, 1080]];
const TOUCH = new Set([390, 430, 768]);

async function jpeg(page, name) {
  const path = join(frames, name + ".jpg");
  for (const quality of [55, 42, 32, 24]) { await page.screenshot({ path, type: "jpeg", quality }); if (statSync(path).size < 150 * 1024) return; }
}
const scrollTo = async (page, y, wait = 1100) => { await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), Math.max(0, Math.round(y))); await page.waitForTimeout(wait); };

const state = (page) => page.evaluate(() => {
  const s = document.querySelector(".showroom-surfex");
  const copy = s.querySelector(".showroom-surfex-copy");
  const v = s.querySelector("video");
  const stage = s.querySelector(".showroom-surfex-stage").getBoundingClientRect();
  const vr = v.getBoundingClientRect();
  const cs = getComputedStyle(copy);
  const parts = [copy.querySelector("h2"), copy.querySelector(".showroom-actions")].map((e) => e.getBoundingClientRect());
  const block = { top: Math.min(...parts.map((r) => r.top)), bottom: Math.max(...parts.map((r) => r.bottom)), left: Math.min(...parts.map((r) => r.left)), right: Math.max(...parts.map((r) => r.right)) };
  const nav = parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78;
  return {
    nav, scrollY: Math.round(scrollY), opacity: +cs.opacity, visibility: cs.visibility, time: +v.currentTime.toFixed(2), duration: +(v.duration || 0).toFixed(2),
    stageTop: Math.round(stage.top), stageH: Math.round(stage.height), stageW: Math.round(stage.width),
    video: { l: Math.round(vr.left), r: Math.round(vr.right), t: Math.round(vr.top), b: Math.round(vr.bottom), w: Math.round(vr.width), h: Math.round(vr.height) },
    blockCentreX: Math.round((block.left + block.right) / 2), blockCentreY: Math.round((block.top + block.bottom) / 2), stageCentreY: Math.round(stage.top + stage.height / 2), stageCentreX: Math.round(stage.left + stage.width / 2),
    blockInside: block.top >= stage.top - 1 && block.bottom <= stage.bottom + 1,
    expanded: s.hasAttribute("data-expanded"), pinned: s.hasAttribute("data-scroll-video"), controls: v.controls, overflowX: document.documentElement.scrollWidth - innerWidth,
  };
});

async function swipe(cdp, x, y, distance) {
  const point = (dy) => [{ x, y: y - dy, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(0) });
  for (let i = 1; i <= 14; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point((distance * i) / 14) }); await new Promise((r) => setTimeout(r, 16)); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
async function expandTest(page, tag, frame, reducedMode) {
  const media = page.locator(".showroom-surfex-media");
  const before = await state(page);
  if (reducedMode) await page.getByRole("button", { name: /Expand Video|Kuza Video/i }).click(); else await media.click();
  await page.waitForTimeout(800);
  const x = await state(page);
  const nat = await page.evaluate(() => { const v = document.querySelector(".showroom-surfex video"); return { fit: getComputedStyle(v).objectFit, vw: v.videoWidth, vh: v.videoHeight }; });
  note(tag, "expand keeps the section at full size (no collapse)", [before.stageH, x.stageH], Math.abs(before.stageH - x.stageH) <= 2);
  note(tag, "expanded video covers the whole section, aspect preserved, controls on", { video: [x.video.w, x.video.h], stage: [x.stageW, x.stageH], fit: nat.fit }, x.expanded && x.video.w >= x.stageW - 2 && x.video.h >= x.stageH - 2 && x.controls && nat.fit === "contain");
  await frame(reducedMode ? "reduced-expanded" : "expanded");
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  const back = await state(page);
  note(tag, "Escape restores the original size", [before.stageH, back.stageH, before.video.w, back.video.w, before.video.h, back.video.h], !back.expanded && Math.abs(back.stageH - before.stageH) <= 2 && Math.abs(back.video.w - before.video.w) <= 2 && Math.abs(back.video.h - before.video.h) <= 2);
  await page.getByRole("button", { name: /Expand Video|Kuza Video/i }).click(); await page.waitForTimeout(500);
  await page.getByRole("button", { name: /Close Video|Funga Video/i }).click(); await page.waitForTimeout(500);
  const closed = await state(page);
  note(tag, "Close Video restores the original size", [before.stageH, closed.stageH], !closed.expanded && Math.abs(closed.stageH - before.stageH) <= 2 && Math.abs(closed.video.h - before.video.h) <= 2);
}
const browser = await chromium.launch();

async function run(vp, locale, reduced, save, touch) {
  const [width, height] = vp;
  const tag = `${width}x${height}-${locale}${reduced ? "-reduced" : ""}${touch ? "-touch" : ""}`;
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
  const page = await context.newPage();
  try {
    await page.goto(base + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
    const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
    if (await gate.count()) await gate.first().click().catch(() => {});
    await page.waitForTimeout(500);
    const sec = await page.evaluate(() => { const r = document.querySelector(".showroom-surfex").getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; });
    const nav = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".showroom-home")).getPropertyValue("--showroom-nav-height")) || 78);
    const frame = async (name) => { if (save) await jpeg(page, `item27-${tag}-${name}`); };
    const vh = height;
    if (reduced) {
      await scrollTo(page, sec.top - nav + 10, 600);
      const s = await state(page);
      note(tag, "reduced: not pinned, text visible, video has controls", s, !s.pinned && s.opacity === 1 && s.visibility === "visible" && s.controls && s.overflowX <= 0);
      await frame("reduced-before");
      await expandTest(page, tag, frame, true);
      return;
    }
    const plan = [["start", 2], ["middle", 0.45 * vh], ["end", 0.9 * vh], ["text-hold", 1.1 * vh], ["hold-late", 1.35 * vh], ["released", sec.height - 0 + 200 - (vh - nav)]];
    const seen = {};
    for (const [name, off] of plan) {
      await scrollTo(page, sec.top - nav + off);
      const s = await state(page); seen[name] = s;
      note(tag, name, { off: Math.round(off), ...s });
      await frame(name);
    }
    const a = seen.start, m = seen.middle, e = seen.end, h = seen["hold-late"], r = seen.released;
    note(tag, "pinned scroll-driven mode on this viewport", a.pinned, a.pinned);
    note(tag, "panel pinned at the header and fits the viewport", [a.stageTop, a.nav, a.stageH, height], Math.abs(a.stageTop - a.nav) <= 2 && a.stageH <= height - a.nav + 1);
    note(tag, "video fits (not cropped, no overflow) and is as large as fits", a.video, a.video.l >= 0 && a.video.r <= width && a.video.t >= a.stageTop - 1 && a.video.b <= a.stageTop + a.stageH + 1 && (a.video.w >= Math.min(a.stageW - 2 * (width <= 600 ? 12 : 24), ((a.stageH - 40) * 16) / 9) - 4) && a.overflowX <= 0);
    note(tag, "clip scrubs with scroll", [a.time, m.time, e.time, m.duration], m.time > a.time + 0.2 && e.time >= m.time && m.duration > 0);
    note(tag, "text hidden before the end", m.opacity, m.opacity < 0.05);
    note(tag, "text centred and fully inside the panel at the end", { x: [e.blockCentreX, e.stageCentreX], y: [e.blockCentreY, e.stageCentreY], inside: e.blockInside }, e.opacity > 0.95 && Math.abs(e.blockCentreX - e.stageCentreX) <= 12 && Math.abs(e.blockCentreY - e.stageCentreY) <= 70 && e.blockInside);
    note(tag, "text and pin hold afterwards", [seen["text-hold"].opacity, h.opacity, h.stageTop], seen["text-hold"].opacity > 0.95 && h.opacity > 0.95 && Math.abs(h.stageTop - h.nav) <= 2);
    note(tag, "released after the hold", r.stageTop, r.stageTop < r.nav - 20);
    // Expand / collapse.
    await scrollTo(page, sec.top - nav + 0.3 * vh, 800);
    await page.locator(".showroom-surfex-media").click();
    await page.waitForTimeout(800);
    const x = await state(page);
    note(tag, "tap/click expands to cover the whole section", [x.video.w, x.video.h, x.stageW, x.stageH], x.expanded && x.video.w >= x.stageW - 2 && x.video.h >= x.stageH - 2 && x.controls);
    await frame("expanded");
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    note(tag, "Escape collapses", (await state(page)).expanded, !(await state(page)).expanded);
    await page.locator(".showroom-surfex-media").focus(); await page.keyboard.press("Space"); await page.waitForTimeout(500);
    const viaSpace = (await state(page)).expanded;
    await page.getByRole("button", { name: /Close Video|Funga Video/i }).click(); await page.waitForTimeout(400);
    note(tag, "Space expands, Close Video collapses", viaSpace, viaSpace && !(await state(page)).expanded);
    note(tag, "no horizontal page overflow", (await state(page)).overflowX, (await state(page)).overflowX <= 0);

    await scrollTo(page, sec.top - nav + 0.3 * vh, 800);
    await expandTest(page, tag, frame, false);
    if (touch) {
      // Real touch-gesture scrolling through CDP: no jump at pin or release, clip keeps advancing.
      await scrollTo(page, sec.top - nav - 0.6 * vh, 500);
      const cdp = await context.newCDPSession(page);
      const samples = [];
      for (let i = 0; i < 40; i++) {
        await swipe(cdp, width / 2, height * 0.78, 0.22 * vh);
        await page.waitForTimeout(450);
        samples.push(await state(page));
        if (samples.at(-1).stageTop < samples.at(-1).nav - 20 && samples.some((s) => s.opacity > 0.95)) break;
      }
      const pinnedRows = samples.filter((s) => s.scrollY >= sec.top - nav && s.scrollY <= sec.top - nav + sec.height - (vh - nav));
      const jumps = pinnedRows.filter((s) => Math.abs(s.stageTop - s.nav) > 2);
      const times = samples.map((s) => s.time);
      note(tag, "touch scroll: panel stays pinned while pinned (no jump)", { pinnedSamples: pinnedRows.length, offPin: jumps.length, scrollY: samples.map((s) => s.scrollY), range: [Math.round(sec.top - nav), Math.round(sec.top - nav + sec.height - (vh - nav))] }, pinnedRows.length >= 4 && jumps.length === 0);
      note(tag, "touch scroll: clip time never goes backwards", times, times.every((t, i) => i === 0 || t >= times[i - 1] - 0.05));
      note(tag, "touch scroll: text appears at the end and the section is then released", { sawText: samples.some((s) => s.opacity > 0.95), last: samples.at(-1).stageTop }, samples.some((s) => s.opacity > 0.95) && samples.at(-1).stageTop < samples.at(-1).nav);
      await cdp.detach();
    }
  } catch (error) { note(tag, "run", String(error).slice(0, 300), false); }
  await context.close();
}

const PART = process.env.PART ?? "all";
if (mode === "frames") {
  if (PART !== "reduced") {
  for (const vp of VIEWPORTS) await run(vp, "en", false, true, TOUCH.has(vp[0]));
  for (const vp of [[390, 844], [1440, 900]]) await run(vp, "sw", false, true, TOUCH.has(vp[0]));
  }
  if (PART !== "normal") {
  for (const vp of VIEWPORTS) await run(vp, "en", true, true, false);
  for (const vp of [[390, 844], [1440, 900], [1440, 1200]]) await run(vp, "sw", true, true, false);
  }
} else {
  for (const locale of ["en", "sw"]) {
    for (const vp of VIEWPORTS) await run(vp, locale, false, false, TOUCH.has(vp[0]));
    for (const vp of VIEWPORTS) await run(vp, locale, true, false, false);
  }
}
writeFileSync(join(here, `results-item27-${mode}.json`), JSON.stringify({ base, results }, null, 2));
await browser.close();
console.log(`\n${results.length} checks, ${results.filter((r) => !r.ok).length} failed`);
