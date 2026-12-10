// UX-07: navigation and language-switch frame timing, polled from Node so it survives document replacement.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const HERE = dirname(fileURLToPath(import.meta.url)), BASE = "http://localhost:3017";
const b = await chromium.launch(); const out = {};
async function probe(p, label, action, ms = 2500) {
  const rows = []; const t0 = Date.now();
  const poll = (async () => { while (Date.now() - t0 < ms) { try { rows.push(await p.evaluate(() => ({ path: location.pathname, main: document.querySelector("main")?.innerText.length ?? -1, h1: document.querySelector("h1")?.innerText.slice(0, 24) ?? "", bg: getComputedStyle(document.body).backgroundColor, loader: !!document.querySelector('[aria-label*="oading"],[aria-label*="akia"],.lattice-loader,[class*="lattice"]') })).then((r) => ({ t: Date.now() - t0, ...r }))); } catch { rows.push({ t: Date.now() - t0, gone: true }); } await p.waitForTimeout(25); } })();
  await action(); await poll;
  const live = rows.filter((r) => !r.gone);
  out[label] = { samples: rows.length, destroyedFrames: rows.filter((r) => r.gone).length, firstNewPathAtMs: live.find((r) => r.path !== live[0].path)?.t ?? null, emptyMainSamples: live.filter((r) => r.main >= 0 && r.main < 40).length, noMainSamples: live.filter((r) => r.main === -1).length, loaderSamples: live.filter((r) => r.loader).length, bgSet: [...new Set(live.map((r) => r.bg))] };
}
for (const reduced of [false, true]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? "reduce" : "no-preference" }); await ctx.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en"));
  const p = await ctx.newPage(); const k = reduced ? "reduced" : "normal";
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await probe(p, `${k}-home-to-shop`, () => p.locator('a[href="/shop"]').first().click().catch(() => p.goto(BASE + "/shop")));
  await p.waitForLoadState("networkidle"); await p.waitForTimeout(500);
  await probe(p, `${k}-shop-to-product`, () => p.locator("main article h3 a").first().click());
  await p.waitForLoadState("networkidle"); await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await probe(p, `${k}-language-en-to-sw`, () => p.locator("header button", { hasText: /^SW$/ }).first().click().catch(() => {}));
  await ctx.close();
}
await b.close(); writeFileSync(join(HERE, "nav-motion.json"), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
