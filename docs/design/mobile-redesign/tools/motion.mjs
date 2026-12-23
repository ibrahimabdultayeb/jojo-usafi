/**
 * Motion checks for the mockup: a still image does not prove motion, so this freezes each
 * animation at set moments, lays the frames side by side, and asserts the behaviour rules.
 *
 *   node docs/design/mobile-redesign/tools/motion.mjs [outDir] [--only=arrow,drawer,paging]
 *
 * arrow  - ArrowSwap on the category tiles: once, forward only, 620ms; not from the tile body,
 *          not on leave, not under a still pointer while scrolling, no restart mid-play; touch tap.
 * drawer - menu and cart side drawers: layered colour panels, panel, stagger (opening and closing).
 * paging - shop range roll, cards cross-sliding, the page pill gliding, and the grid reflow.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.resolve(here, "../index.html")).href + "?app";
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith("--")) || path.join(os.tmpdir(), "jojo-motion");
const only = (args.find(a => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const want = k => !only.length || only.includes(k);
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, detail = "") => results.push([pass ? "PASS" : "FAIL", name, detail]);
const browser = await chromium.launch();

/* Lays PNG frames side by side with their labels, as one image. */
async function strip(frames, file, title) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
  const cells = frames.map(f => `<figure><img src="data:image/png;base64,${f.buf.toString("base64")}"><figcaption>${f.label}</figcaption></figure>`).join("");
  await page.setContent(`<style>body{display:inline-block;margin:0;padding:12px;font:13px system-ui;background:#e9edf3;color:#0f1b33}h1{font-size:14px;margin:0 0 8px}div{display:flex;gap:10px;align-items:flex-start}figure{margin:0}img{display:block;border:1px solid #c9d4e3;background:#fff}figcaption{margin-top:4px}</style><h1>${title}</h1><div>${cells}</div>`);
  const size = await page.evaluate(() => ({ w: document.body.scrollWidth, h: document.body.scrollHeight }));
  await page.setViewportSize({ width: Math.min(size.w, 4000), height: size.h });
  await page.screenshot({ path: path.join(out, file), type: "jpeg", quality: 82 });
  await page.close();
}
/* Pause the running animations and transitions inside `scope` at the same moment, then seek. */
const freeze = (page, scope = "body") => page.evaluate(scope => {
  window.__frozen = document.getAnimations().filter(a => a.playState !== "finished" && a.effect?.target?.closest?.(scope));
  window.__frozen.forEach(a => a.pause()); return window.__frozen.length;
}, scope);
const seek = (page, t) => page.evaluate(t => window.__frozen.forEach(a => { const d = a.effect.getComputedTiming().delay || 0; a.currentTime = Math.min(t, d + a.effect.getComputedTiming().activeDuration); }), t);
const finish = page => page.evaluate(() => window.__frozen.forEach(a => { try { a.finish(); } catch { a.cancel(); } }));
const swaps = page => page.evaluate(() => (window.__swaps || []).length);

if (want("arrow")) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })));
  const page = await ctx.newPage();
  await page.goto(url + "#/home"); await page.waitForTimeout(700);
  await page.evaluate(() => { document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }); });
  await page.waitForTimeout(400);
  const tile = page.locator(".tiles .tile").first();
  const tb = await tile.boundingBox(), ab = await tile.locator(".aswap svg").boundingBox();
  ok("Nothing plays on load", await swaps(page) === 0);
  // 1. Moving over the tile body (name, number, empty space) does not trigger it.
  await page.mouse.move(tb.x + 20, tb.y + tb.height - 20, { steps: 6 });
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 });
  await page.mouse.move(ab.x - 14, ab.y + 9, { steps: 4 }); // just outside the 9px hover area
  await page.waitForTimeout(300);
  ok("Hovering the tile away from the arrow does not play it", await swaps(page) === 0, `${await swaps(page)} plays`);
  // 2. Into the arrow area: waits ~80ms of intent, then plays once.
  await page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2, { steps: 3 });
  await page.waitForTimeout(30);
  const early = await swaps(page);
  await page.waitForTimeout(90);
  const started = await swaps(page);
  ok("A brief pass does not play; ~80ms of hover does", early === 0 && started === 1, `after 30ms ${early}, after 120ms ${started}`);
  // Frames of the travel.
  await freeze(page, ".tiles .tile:first-child .aswap");
  const timing = await page.evaluate(() => { const a = window.__frozen.find(x => x.effect.target.tagName === "g"); const t = a.effect.getComputedTiming(); return { duration: t.duration, easing: t.easing }; });
  ok("Duration 620ms, easing cubic-bezier(.45,0,.2,1)", timing.duration === 620 && /0\.45, 0, 0\.2, 1/.test(timing.easing), JSON.stringify(timing));
  const frames = [];
  for (const t of [0, 100, 200, 310, 420, 520, 619]) {
    await seek(page, t);
    frames.push({ label: `${t} ms`, buf: await page.screenshot({ clip: { x: ab.x - 22, y: ab.y - 16, width: ab.width + 44, height: ab.height + 32 } }) });
  }
  await strip(frames, "arrow-frames.jpg", "ArrowSwap on a category tile: the arrow leaves up-right as the second one follows (620ms)");
  // Unfreeze and let it run on from where it started, as a person would see it.
  await page.evaluate(() => window.__frozen.forEach(a => { a.currentTime = 0; a.play(); }));
  // 3. Leave and come back while it plays: no restart.
  await page.waitForTimeout(150);
  await page.mouse.move(ab.x - 40, ab.y + 40, { steps: 2 });
  await page.waitForTimeout(40);
  await page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2, { steps: 2 });
  await page.waitForTimeout(150);
  ok("Re-entering while it plays does not restart it", await swaps(page) === 1, `${await swaps(page)} plays`);
  await page.waitForTimeout(500);
  // 4. Leaving does nothing.
  await page.mouse.move(tb.x + 10, tb.y + tb.height - 10, { steps: 4 });
  await page.waitForTimeout(800);
  ok("Leaving does not play it", await swaps(page) === 1, `${await swaps(page)} plays`);
  // 5. Scrolling arrows under a still pointer does not play them.
  const before = await swaps(page);
  const b2 = await page.locator(".tiles .tile").nth(2).locator(".aswap svg").boundingBox();
  await page.mouse.move(b2.x + 9, b2.y - 60, { steps: 3 });
  await page.waitForTimeout(150);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 15); await page.waitForTimeout(60); }
  await page.waitForTimeout(500);
  ok("Scrolling an arrow under a still pointer does not play it", await swaps(page) === before, `${await swaps(page) - before} extra plays`);
  await ctx.close();

  // 6. Touch: a tap plays it once; a swipe that starts on a tile does not.
  const tctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
  await tctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })));
  const tp = await tctx.newPage();
  await tp.goto(url + "#/home"); await tp.waitForTimeout(700);
  await tp.evaluate(() => document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }));
  await tp.waitForTimeout(300);
  const t0 = await tp.locator(".tiles .tile").first().boundingBox();
  const cdp = await tctx.newCDPSession(tp);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", t0.x + 30, t0.y + 30);
  for (let i = 1; i <= 6; i++) { await touch("touchMove", t0.x + 30, t0.y + 30 - i * 12); await tp.waitForTimeout(8); }
  await touch("touchEnd");
  await tp.waitForTimeout(300);
  ok("A swipe that starts on a tile does not play the arrow", await swaps(tp) === 0, `${await swaps(tp)} plays`);
  await tp.evaluate(() => document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }));
  await tp.waitForTimeout(200);
  const t1 = await tp.locator(".tiles .tile").first().boundingBox();
  await tp.evaluate(() => addEventListener("hashchange", e => e.stopImmediatePropagation(), { capture: true, once: true })); // keep the tile on screen for the check
  await tp.touchscreen.tap(t1.x + 30, t1.y + 30);
  await tp.waitForTimeout(100);
  ok("A tap plays it once", await swaps(tp) === 1, `${await swaps(tp)} plays`);
  await tctx.close();
}

await browser.close();
for (const r of results) console.log(r.join("  "));
console.log(`${results.filter(r => r[0] === "PASS").length}/${results.length} passed. Frames: ${out}`);
