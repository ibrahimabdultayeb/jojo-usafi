// UX-07 motion review: frame-timed measurements of the main transitions, normal and reduced motion.
// Read-only (client-side cart only). Usage: node docs/qa/UX-07/motion.mjs  (server on :3017) -> motion.json
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const BASE = "http://localhost:3017", HERE = dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch(); const out = {};
const CLS = `window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:"layout-shift",buffered:true});`;

for (const reduced of [false, true]) {
  const tag = reduced ? "reduced" : "normal", r = (out[tag] = {});
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en")); await ctx.addInitScript(CLS);
  const p = await ctx.newPage();

  // Home hero entrance: opacity/transform of the hero copy over the first second.
  await p.goto(BASE + "/", { waitUntil: "commit" });
  r.heroEntrance = await p.evaluate(() => new Promise((res) => { const s = []; const t0 = performance.now(); const el = () => document.querySelector(".showroom-hero-copy"); const tick = () => { const e = el(); if (e) { const c = getComputedStyle(e); s.push([Math.round(performance.now() - t0), +(+c.opacity).toFixed(2), c.transform === "none" ? 0 : Math.round(new DOMMatrix(c.transform).m42)]); } if (performance.now() - t0 < 1400) requestAnimationFrame(tick); else res(s.filter((_, i) => i % 6 === 0)); }; tick(); }));
  await p.waitForLoadState("networkidle");

  // Page navigation: home -> shop via header link. Sample every frame for text content / loader / blank states.
  const nav = p.evaluate(() => new Promise((res) => { const s = []; const t0 = performance.now(); const tick = () => { const m = document.querySelector("main"); s.push({ t: Math.round(performance.now() - t0), path: location.pathname, mainText: m ? m.innerText.length : -1, loader: !!document.querySelector("[class*=loading],[role=status] [class*=lattice],.admin-loading-state,[data-loading]") }); if (performance.now() - t0 < 2500) requestAnimationFrame(tick); else res(s); }; tick(); }));
  await p.locator('a[href="/shop"]').first().click().catch(async () => { await p.goto(BASE + "/shop"); });
  const ns = await nav; const arrive = ns.find((x) => x.path === "/shop");
  r.navigation = { arrivedAtMs: arrive?.t ?? null, blankFrames: ns.filter((x) => x.path === "/shop" && x.mainText < 50).length, minMainTextAfterArrive: Math.min(...ns.filter((x) => x.path === "/shop").map((x) => x.mainText)), loaderFrames: ns.filter((x) => x.loader).length };
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(600);

  // Filter change: category tab. Card count over time, layout shift, time to settle.
  const f = p.evaluate(() => new Promise((res) => { const s = []; const t0 = performance.now(); window.__cls = 0; const tick = () => { s.push([Math.round(performance.now() - t0), document.querySelectorAll("main article").length, location.search]); if (performance.now() - t0 < 1800) requestAnimationFrame(tick); else res({ s, cls: window.__cls }); }; tick(); }));
  await p.locator("[data-qa-anchor=shop-filters] [role=radio]").nth(1).click();
  const fr = await f; const counts = fr.s.map((x) => x[1]);
  r.filterChange = { minCards: Math.min(...counts), maxCards: Math.max(...counts), urlChangedAtMs: fr.s.find((x) => x[2])?.[0] ?? null, emptyFrames: counts.filter((c) => c === 0).length, cls: +fr.cls.toFixed(3), settledAtMs: fr.s.find((x, i) => i > 3 && x[1] > 0 && fr.s.slice(i).every((y) => y[1] === x[1]))?.[0] ?? null };

  // Add to cart from a card: feedback timing (button changes + header badge).
  await p.goto(BASE + "/shop", { waitUntil: "networkidle" });
  const a = p.evaluate(() => new Promise((res) => { const s = []; const t0 = performance.now(); const tick = () => { const badge = document.querySelector('[data-qa-anchor="cart"] span')?.textContent ?? ""; const dlg = !!document.querySelector("dialog.slide-over[open]"); s.push([Math.round(performance.now() - t0), badge, dlg]); if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else res(s); }; tick(); }));
  await p.locator("main article button").first().click({ timeout: 8000 }).catch(() => {});
  const as = await a; r.addToCart = { badgeChangedAtMs: as.find((x) => x[1] && x[1] !== as[0][1])?.[0] ?? null, drawerOpenedAtMs: as.find((x) => x[2])?.[0] ?? null };
  if (await p.locator("dialog.slide-over[open]").count()) { await p.keyboard.press("Escape"); await p.waitForTimeout(700); }

  // Cart drawer: panel transform per frame on open and close.
  const sample = (ms) => p.evaluate((d) => new Promise((res) => { const s = []; const t0 = performance.now(); const tick = () => { const pn = document.querySelector("dialog.slide-over .slide-over-panel"); const bk = document.querySelector("dialog.slide-over .slide-over-backdrop"); s.push([Math.round(performance.now() - t0), pn ? Math.round(new DOMMatrix(getComputedStyle(pn).transform).m41) : null, bk ? +(+getComputedStyle(bk).opacity).toFixed(2) : null]); if (performance.now() - t0 < d) requestAnimationFrame(tick); else res(s); }; tick(); }), ms);
  const open = sample(900); await p.locator('[data-qa-anchor="cart"]').first().click(); const os = await open;
  const xs = os.map((x) => x[1]).filter((x) => x !== null);
  r.drawerOpen = { frames: os.length, startX: xs[0], endX: xs.at(-1), reachedRestAtMs: os.find((x) => x[1] === 0)?.[0] ?? null, monotonic: xs.every((x, i) => i === 0 || x <= xs[i - 1] + 1), backdropMax: Math.max(...os.map((x) => x[2] ?? 0)) };
  await p.waitForTimeout(500);
  const close = sample(900); await p.keyboard.press("Escape"); const cs = await close; const cx = cs.map((x) => x[1]).filter((x) => x !== null);
  r.drawerClose = { frames: cs.length, startX: cx[0], maxX: Math.max(...cx), goneAtMs: cs.find((x) => x[1] === null)?.[0] ?? null, monotonic: cx.every((x, i) => i === 0 || x >= cx[i - 1] - 1) };

  // Language switch: EN -> SW. Time until text changes; frames with empty main.
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  const l = p.evaluate(() => new Promise((res) => { const s = []; const t0 = performance.now(); const tick = () => { const h = document.querySelector("h1"); s.push([Math.round(performance.now() - t0), location.pathname, (h?.innerText ?? "").length]); if (performance.now() - t0 < 2500) requestAnimationFrame(tick); else res(s); }; tick(); }));
  await p.locator("header button", { hasText: /^SW$/ }).first().click().catch(() => {}); const ls = await l;
  r.languageSwitch = { toSwAtMs: ls.find((x) => x[1].startsWith("/sw"))?.[0] ?? null, emptyH1Frames: ls.filter((x) => x[2] === 0).length };
  r.clsHomeToEnd = +(await p.evaluate(() => window.__cls)).toFixed(3);
  await ctx.close();
}
await b.close(); writeFileSync(join(HERE, "motion.json"), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
