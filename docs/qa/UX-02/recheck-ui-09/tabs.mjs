// UX-02b K-4: on a fresh load of each filtered /shop URL, when is the active filter tab fully
// visible inside its strip? Read-only (GET loads; tab clicks only to discover filter URLs).
// Usage (repo root, production server on :3005): node docs/qa/UX-02/recheck-ui-09/tabs.mjs
//   UX02_BYPASS_CSP=0  enforce the app CSP     UX02B_TMP=1  also save full-page homes to tmp/ (git-ignored)
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.UX02_BASE ?? "http://localhost:3005";
const HERE = dirname(fileURLToPath(import.meta.url));
const BYPASS = process.env.UX02_BYPASS_CSP !== "0";
const H = { 390: 844, 430: 932 };
const pre = (loc) => (loc === "sw" ? "/sw" : "");
const out = { base: BASE, capturedAt: new Date().toISOString(), bypassCSP: BYPASS, filters: [], cases: [], errors: {} };

/** In-page: is the active tab of the shop filter strip fully inside the strip's visible box? */
const VISIBLE = () => {
  const strip = document.querySelector("[data-qa-anchor=shop-filters] .filter-tabs-scroll");
  const active = strip?.querySelector('[aria-checked="true"]');
  if (!strip || !active) return null;
  const s = strip.getBoundingClientRect(), a = active.getBoundingClientRect();
  const left = s.left + strip.clientLeft, right = left + strip.clientWidth;
  return { visible: a.left >= left - 0.5 && a.right <= right + 0.5, text: active.textContent.replace(/\s+/g, " ").trim(), activeLeft: Math.round(a.left - left), activeRight: Math.round(a.right - left), stripW: strip.clientWidth, scrollLeft: Math.round(strip.scrollLeft), pageScrollY: Math.round(scrollY) };
};

const browser = await chromium.launch();
try {
  // 1) Discover filter URLs from the real strip (one context, EN, 1440).
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: BYPASS });
    await ctx.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/shop`, { waitUntil: "networkidle", timeout: 120_000 });
    const n = await page.locator("[data-qa-anchor=shop-filters] [role=radio]").count();
    for (let i = 1; i < n; i++) {
      await page.goto(`${BASE}/shop`, { waitUntil: "networkidle", timeout: 120_000 });
      const tab = page.locator("[data-qa-anchor=shop-filters] [role=radio]").nth(i);
      const label = (await tab.textContent()).replace(/\s+/g, " ").trim();
      await tab.click();
      await page.waitForURL(/[?&](category|need)=/, { timeout: 20_000 }).catch(() => {});
      const u = new URL(page.url());
      if (u.search) out.filters.push({ label, query: u.search });
    }
    await ctx.close();
  }
  // 2) First-paint check per locale x width x filter. An init script records, every animation
  //    frame from document start, when the strip first exists and when its active tab is first
  //    fully visible (survives document replacement, unlike polling from outside).
  const RECORDER = `(() => { const r = window.__ux02b = { stripAt: null, visibleAtStrip: null, visibleAt: null };
    const vis = ${VISIBLE.toString()};
    const tick = () => { const v = vis(); if (v) { if (r.stripAt == null) { r.stripAt = performance.now(); r.visibleAtStrip = v.visible; }
      if (v.visible && r.visibleAt == null) r.visibleAt = performance.now(); }
      if (r.visibleAt == null && performance.now() < 20000) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); })();`;
  // UX02B_THROTTLE=1 adds a slow-network + 4x CPU pass for the right-most filters (realistic phone).
  const passes = [{ throttled: false, filters: out.filters, widths: [390, 430] }];
  if (process.env.UX02B_THROTTLE === "1") passes.push({ throttled: true, filters: out.filters.filter((f) => /kitchen|washroom/.test(f.query)), widths: [390] });
  for (const pass of passes) for (const loc of ["en", "sw"]) for (const w of pass.widths) for (const f of pass.filters) {
    const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 1, bypassCSP: BYPASS });
    await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
    await ctx.addInitScript(RECORDER);
    const page = await ctx.newPage();
    if (pass.throttled) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const url = `${pre(loc)}/shop${f.query}`;
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
    page.on("console", (m) => { if (m.type() === "error" && /#418|hydrat/i.test(m.text())) errs.push(`console: ${m.text().slice(0, 160)}`); });
    await page.goto(BASE + url, { waitUntil: "load", timeout: 120_000 });
    await page.waitForLoadState("networkidle", { timeout: 60_000 }).catch(() => {});
    await page.waitForTimeout(800);
    const settled = await page.evaluate(VISIBLE);
    const rec = await page.evaluate(() => window.__ux02b);
    const timing = await page.evaluate(() => ({ fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1), dcl: Math.round(performance.getEntriesByType("navigation")[0]?.domContentLoadedEventEnd ?? -1) }));
    const r = (v) => (v == null ? null : Math.round(v));
    out.cases.push({ loc, w, url, filter: f.label, throttled: pass.throttled, stripAtMs: r(rec?.stripAt), visibleAtFirstStripFrame: rec?.visibleAtStrip ?? null, visibleAtMs: r(rec?.visibleAt), fcpMs: timing.fcp, dclMs: timing.dcl, settled });
    if (errs.length) out.errors[`${pass.throttled ? "throttled " : ""}${loc}-${w} ${url}`] = errs;
    await ctx.close();
  }
  // 3) Optional temporary full-page homes for the visual regression look (not committed).
  if (process.env.UX02B_TMP === "1") {
    mkdirSync(join(HERE, "tmp"), { recursive: true });
    for (const loc of ["sw", "en"]) for (const w of [390, 430]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 1, bypassCSP: BYPASS });
      await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
      const page = await ctx.newPage();
      await page.goto(`${BASE}${pre(loc)}/`, { waitUntil: "networkidle", timeout: 120_000 });
      const hgt = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < hgt; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(100); }
      await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(500);
      writeFileSync(join(HERE, "tmp", `${loc}-${w}-home-full.jpg`), await sharp(await page.screenshot({ fullPage: true })).jpeg({ quality: 72, mozjpeg: true }).toBuffer());
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  writeFileSync(join(HERE, "tabs.json"), JSON.stringify(out, null, 1));
  const sum = (c) => ({ cases: c.length, visibleSettled: c.filter((x) => x.settled?.visible).length, visibleInFirstStripFrame: c.filter((x) => x.visibleAtFirstStripFrame).length,
    noTiming: c.filter((x) => x.visibleAtMs == null).map((x) => `${x.loc}-${x.w} ${x.url}`), pageScrolled: c.filter((x) => x.settled?.pageScrollY).length,
    visibleMinusFcpMs: c.filter((x) => x.visibleAtMs != null).map((x) => x.visibleAtMs - x.fcpMs) });
  out.summary = { filters: out.filters.map((f) => f.query), normal: sum(out.cases.filter((x) => !x.throttled)), throttled: sum(out.cases.filter((x) => x.throttled)), errorUrls: Object.keys(out.errors) };
  writeFileSync(join(HERE, "tabs.json"), JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out.summary));
}
