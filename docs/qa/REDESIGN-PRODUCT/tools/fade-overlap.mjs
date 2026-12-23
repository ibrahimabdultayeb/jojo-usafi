// Size tap far below the photo: is the cross-fade seen? Samples every frame: scroll position,
// the new photo layer's opacity and how much of the photo is on screen. Local server only.
// Usage: node fade-overlap.mjs [out.json]
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const SLUG = "multix-multipurpose-detergent-lemon-fresh";
// Every tap is on a chip that is fully on screen (a shopper cannot tap one they cannot see;
// the robot would otherwise scroll to it first and fake a jump).
const cases = [
  { name: "phone 390, tapped far below", width: 390, height: 844, touch: true, scroll: 420 },
  { name: "phone 320, tapped far below", width: 320, height: 568, touch: true, scroll: 520 },
  { name: "phone 430, tapped far below", width: 430, height: 932, touch: true, scroll: 440 },
  { name: "tablet 820, scrolled (photo is sticky)", width: 820, height: 1180, touch: true, scroll: 220 },
  { name: "laptop 1440, photo in view (today's case)", width: 1440, height: 900, touch: false, scroll: 0 },
  { name: "laptop 1440, scrolled to the chips", width: 1440, height: 900, touch: false, scroll: 380 },
  { name: "phone 390, reduced motion", width: 390, height: 844, touch: true, scroll: 420, reduce: true },
];
const browser = await chromium.launch();
const report = [];
let failures = 0;
try {
  for (const c of cases) {
    const ctx = await browser.newContext({ viewport: { width: c.width, height: c.height }, hasTouch: c.touch, isMobile: c.touch, reducedMotion: c.reduce ? "reduce" : "no-preference" });
    await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
    const page = await ctx.newPage();
    await page.goto(`${base}/product/${SLUG}-750ml`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
    await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), c.scroll);
    await page.waitForTimeout(400);
    await page.evaluate(() => {
      window.__f = [];
      const t0 = performance.now();
      const tick = () => {
        const hero = document.querySelector("[data-pdp=slide][data-current=true] [data-pdp=hero]") ?? document.querySelector("[data-pdp=hero]");
        const imgs = hero ? [...hero.querySelectorAll("img")] : [];
        const r = hero?.getBoundingClientRect();
        const head = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        const seen = r ? Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, Math.max(0, head))) / r.height : 0;
        window.__f.push({ t: Math.round(performance.now() - t0), y: Math.round(scrollY), layers: imgs.length, top: imgs.length > 1 ? +getComputedStyle(imgs.at(-1)).opacity : null, seen: +seen.toFixed(2), url: location.pathname.slice(-4) });
        if (performance.now() - t0 < 1600) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const chip = page.locator(".pdp-chip", { hasText: "5LT" });
    const box = await chip.boundingBox();
    const head = await page.evaluate(() => document.querySelector("header")?.getBoundingClientRect().bottom ?? 0);
    if (!box || box.y < head || box.y + box.height > c.height) throw Error(`${c.name}: the chip is not on screen (y ${box?.y}); pick another scroll position`);
    await chip.click();
    await page.waitForTimeout(1700);
    const f = await page.evaluate(() => window.__f);
    const fading = f.filter(x => x.top !== null && x.top > 0.02 && x.top < 0.98);
    const moved = f.filter((x, i) => i && x.y !== f[i - 1].y);
    const jumps = f.slice(1).map((x, i) => Math.abs(x.y - f[i].y));
    const fadeStart = fading[0]?.t ?? null, fadeEnd = fading.at(-1)?.t ?? null;
    const glideStart = moved[0]?.t ?? null, glideEnd = moved.at(-1)?.t ?? null;
    const minSeen = fading.length ? Math.min(...fading.map(x => x.seen)) : null;
    const endY = f.at(-1).y, endUrl = f.at(-1).url;
    const r = { case: c.name, glide: glideStart === null ? "none" : `${glideStart}-${glideEnd}ms ${c.scroll}->${endY}px`, fade: fadeStart === null ? "instant" : `${fadeStart}-${fadeEnd}ms`, photoOnScreenDuringFade: minSeen, biggestStep: Math.max(...jumps), endY, endUrl };
    let pass = endUrl === "-5lt";
    if (c.reduce) pass &&= fading.length <= 1 && (c.scroll === 0 || endY < c.scroll) && Math.max(...jumps) >= 0;
    else if (c.scroll > 0 && glideStart !== null) {
      // Seen: at least half the photo on screen for the whole fade; overlapping the glide; never the page top; no snap.
      pass &&= minSeen !== null && minSeen >= 0.5 && fadeStart < glideEnd && endY > 0 && Math.max(...jumps) < 90;
    } else pass &&= minSeen === null || minSeen >= 0.5;
    if (!pass) failures++;
    report.push({ ...r, pass });
    console.log(`${pass ? "PASS" : "FAIL"}  ${c.name}: glide ${r.glide}; fade ${r.fade}; photo on screen during fade >= ${minSeen}; biggest scroll step ${r.biggestStep}px`);
    await ctx.close();
  }
} finally { await browser.close(); }
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(report, null, 1));
process.exitCode = failures ? 1 : 0;
