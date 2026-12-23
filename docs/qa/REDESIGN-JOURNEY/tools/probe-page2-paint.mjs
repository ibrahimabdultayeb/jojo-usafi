// Scratch: is WebKit's washed-out page after Next a lasting state, the focus ring, or a paint state?
import { webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
const OUT = "docs/qa/REDESIGN-JOURNEY/evidence-fixes/scratch";
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
await ctx.route("**/*", async r => {
  const u = new URL(r.request().url());
  if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
  if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
  if (r.request().resourceType() === "document") {
    const res = await r.fetch(); const hd = { ...res.headers() };
    for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
    return r.fulfill({ response: res, headers: hd });
  }
  return r.continue();
});
await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "sw"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
const page = await ctx.newPage();
await page.goto(BASE + "/sw/shop", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const shot = n => page.screenshot({ path: `${OUT}/paint-${n}.jpg`, type: "jpeg", quality: 75, clip: { x: 0, y: 0, width: 390, height: 260 } });
await shot("0-page1");
await page.locator('section nav [rel="next"]').filter({ visible: true }).first().tap();
await page.waitForFunction(() => /page=2/.test(location.search));
for (const t of [400, 1500, 4000]) { await page.waitForTimeout(t === 400 ? 400 : t - 400); await shot(`1-after-${t}ms`); }
const anims = await page.evaluate(() => document.getAnimations().map(a => `${a.animationName ?? a.transitionProperty ?? "anim"} ${a.playState} on ${a.effect?.target?.className?.toString().split(" ")[0] ?? a.effect?.target?.tagName}`).slice(0, 10));
console.log("animations still present:", JSON.stringify(anims));
await page.evaluate(() => document.activeElement?.blur());
await page.waitForTimeout(400);
await shot("2-after-blur");
await page.mouse.wheel(0, 1); await page.evaluate(() => window.scrollBy(0, 1)); await page.waitForTimeout(400);
await shot("3-after-1px-scroll");
await b.close();
