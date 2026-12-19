// Real touch swipes down through Shelf -> Surfex -> Ordering -> Closing -> Footer. Server :3005.
//   node docs/qa/MOB-HOME-B/touch.mjs <before|after>
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const label = process.argv[2] ?? "after";
const DEVICES = [[390, 844, 3], [390, 734, 3], [360, 640, 3], [320, 568, 3], [430, 932, 3], [844, 390, 3], [768, 1024, 2], [820, 1180, 2]];
const browser = await chromium.launch();
const results = [];
async function swipe(cdp, x, y, distance) {
  const pt = (dy) => [{ x, y: y - dy, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(0) });
  for (let i = 1; i <= 12; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt((distance * i) / 12) }); await new Promise((r) => setTimeout(r, 16)); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
for (const locale of ["en", "sw"]) for (const [w, h, d] of DEVICES) {
  if (process.env.ONLY && process.env.ONLY !== `${w}x${h}-${locale}`) continue;
  const tag = `${w}x${h}-${locale}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 100)));
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(500);
  const start = await page.evaluate(() => document.querySelector("#featured-products").getBoundingClientRect().top + scrollY - 200);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), start);
  await page.waitForTimeout(500);
  const cdp = await ctx.newCDPSession(page);
  const samples = [];
  for (let i = 0; i < 60; i++) {
    await swipe(cdp, w / 2, h * 0.78, Math.round(h * 0.3));
    await page.waitForTimeout(420);
    samples.push(await page.evaluate(() => ({ y: Math.round(scrollY), max: Math.round(document.documentElement.scrollHeight - innerHeight), progress: +(document.querySelector(".showroom-order-steps")?.style.getPropertyValue("--order-progress") || NaN), overflow: document.documentElement.scrollWidth - innerWidth })));
    if (samples.at(-1).y >= samples.at(-1).max - 2) break;
  }
  const ys = samples.map((s) => s.y);
  const progress = samples.map((s) => s.progress).filter((p) => !Number.isNaN(p));
  const stalled = ys.some((y, i) => i > 0 && i < ys.length - 1 && y - ys[i - 1] < 15);
  const reachedEnd = samples.at(-1).y >= samples.at(-1).max - 2;
  const backwards = ys.some((y, i) => i > 0 && y < ys[i - 1] - 2);
  const mono = progress.every((p, i) => i === 0 || p >= progress[i - 1] - 0.001);
  const sawStart = progress.some((p) => p === 0), sawFull = progress.some((p) => p === 1);
  const ok = reachedEnd && !stalled && !backwards && mono && sawFull && samples.every((s) => s.overflow <= 0) && errors.length === 0;
  results.push({ tag, ys: ys.slice(0, 70), ok, swipes: samples.length, reachedEnd, stalled, backwards, progressMonotonic: mono, sawStart, sawFull, maxOverflow: Math.max(...samples.map((s) => s.overflow)), errors });
  console.log(ok ? "ok  " : "FAIL", tag, JSON.stringify({ swipes: samples.length, reachedEnd, stalled, backwards, mono, sawStart, sawFull }));
  await ctx.close();
}
writeFileSync(`docs/qa/MOB-HOME-B/touch-${label}.json`, JSON.stringify(results, null, 2));
await browser.close();
console.log(`${results.length} runs, ${results.filter((r) => !r.ok).length} failed`);
