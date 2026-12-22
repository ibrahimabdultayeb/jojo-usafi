// Home hero bottles: sizes, bytes and finish times on simulated 4G, before and after.
//   node hero.mjs slots                 rendered slot size of each bottle at many screen sizes
//   node hero.mjs run <before|after>    3 fresh-cache loads per size on 4G; bytes, finish times, positions
//   node hero.mjs shots <before|after>  unthrottled, reduced-motion screenshots for the visual comparison
// LOCAL ONLY: aborts every request that is not 127.0.0.1:3403 or the local Supabase.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");
const OUT = new URL("../", import.meta.url);
const [mode, phase = "before"] = process.argv.slice(2);

// width, height, device pixel ratio, phone?
export const SIZES = [
  [320, 568, 3, true], [390, 844, 3, true], [390, 844, 2, true], [430, 932, 3, true],
  [768, 1024, 2, true], [1024, 768, 2, false], [1440, 900, 2, false], [1920, 1080, 1, false],
];
const FOURG = { offline: false, latency: 150, downloadThroughput: 4_000_000 / 8, uploadThroughput: 1_000_000 / 8 };

async function context(browser, [w, h, dpr, mobile], reduced = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.route("**/*", route => [BASE, DB].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
  await ctx.addInitScript(() => {
    try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {}
    // Record when all three bottles are fully loaded (polled from the very start of the page).
    const start = () => {
      const t = setInterval(() => {
        const imgs = [...document.querySelectorAll(".showroom-stand-product img")];
        if (imgs.length === 3 && imgs.every(i => i.complete && i.naturalWidth > 0)) { window.__bottlesDone = Math.round(performance.now()); clearInterval(t); }
      }, 25);
    };
    start();
  });
  return ctx;
}

const stands = page => page.evaluate(() => [...document.querySelectorAll(".showroom-stand-product")].map(link => {
  const img = link.querySelector("img"); const r = img.getBoundingClientRect(); const l = link.getBoundingClientRect();
  const name = [...link.classList].find(c => c.startsWith("showroom-stand-") && c !== "showroom-stand-product").replace("showroom-stand-", "");
  return { name, link: [l.left, l.top, l.width, l.height].map(v => +v.toFixed(2)), img: [r.left, r.top, r.width, r.height].map(v => +v.toFixed(2)), src: img.currentSrc.replace(location.origin, ""), natural: [img.naturalWidth, img.naturalHeight] };
}));

const browser = await chromium.launch();
try {
  if (mode === "slots") {
    const rows = [];
    for (const w of [320, 360, 375, 390, 412, 430, 480, 540, 600, 640, 700, 768, 820, 900, 1024, 1100, 1200, 1280, 1366, 1440, 1536, 1680, 1920, 2240, 2560, 3440]) {
      for (const h of w < 640 ? [560, 740, 932] : w < 1024 ? [600, 1024, 1366] : [700, 900, 1440]) {
        const ctx = await context(browser, [w, h, 1, w < 1024]);
        const page = await ctx.newPage();
        await page.goto(BASE + "/", { waitUntil: "load" });
        await page.waitForTimeout(300);
        rows.push({ w, h, stands: (await stands(page)).map(s => [s.name, Math.round(s.img[2]), Math.round(s.img[3])]) });
        await ctx.close();
      }
    }
    for (const r of rows) console.log(r.w + "x" + r.h, r.stands.map(s => `${s[0]} ${s[1]}x${s[2]}`).join("  "));
    mkdirSync(new URL("measurements/", OUT), { recursive: true });
    writeFileSync(new URL("measurements/hero-slots.json", OUT), JSON.stringify(rows, null, 1));
  }

  if (mode === "run") {
    const result = {};
    for (const size of SIZES) {
      const key = `${size[0]}x${size[1]}@${size[2]}x`;
      const runs = [];
      for (let i = 0; i < 3; i++) {
        const ctx = await context(browser, size);
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        await cdp.send("Network.emulateNetworkConditions", FOURG);
        await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
        const req = {}; let t0 = null;
        cdp.on("Network.requestWillBeSent", e => { req[e.requestId] = { url: e.request.url.replace(BASE, ""), start: e.timestamp }; if (t0 === null && e.type === "Document") t0 = e.timestamp; });
        cdp.on("Network.loadingFinished", e => { if (req[e.requestId]) Object.assign(req[e.requestId], { end: e.timestamp, bytes: e.encodedDataLength }); });
        await page.goto(BASE + "/", { waitUntil: "load", timeout: 120000 });
        await page.waitForFunction(() => window.__bottlesDone, null, { timeout: 120000, polling: 100 });
        await page.waitForTimeout(400);
        const s = await stands(page);
        const done = await page.evaluate(() => window.__bottlesDone);
        // Only the three hero cut-outs (originals or sized copies), not the brand logos.
        const files = Object.values(req).filter(r => /\/showroom\/(hero\/|cutouts\/)?(multix-5l|ozone-15l|softi-500ml)[-.]/.test(r.url));
        const bottleBytes = files.reduce((a, f) => a + (f.bytes ?? 0), 0);
        const lastFinish = Math.max(...files.map(f => (f.end - t0) * 1000));
        const allBytes = Object.values(req).reduce((a, f) => a + (f.bytes ?? 0), 0);
        runs.push({ bottlesCompleteMs: done, bottleDownloadsFinishMs: Math.round(lastFinish), bottleKB: +(bottleBytes / 1024).toFixed(1), pageKB: Math.round(allBytes / 1024),
          files: files.map(f => ({ url: f.url, kb: +((f.bytes ?? 0) / 1024).toFixed(1), finishMs: Math.round((f.end - t0) * 1000) })), stands: s });
        if (i === 0) {
          mkdirSync(new URL(`${phase}/`, OUT), { recursive: true });
          await page.screenshot({ path: fileURLToPath(new URL(`${phase}/hero-${key}.png`, OUT)) });
        }
        await ctx.close();
      }
      const med = a => [...a].sort((x, y) => x - y)[1];
      result[key] = { medianBottlesCompleteMs: med(runs.map(r => r.bottlesCompleteMs)), medianDownloadsFinishMs: med(runs.map(r => r.bottleDownloadsFinishMs)), bottleKB: runs[0].bottleKB, pageKB: med(runs.map(r => r.pageKB)), runs };
      console.log(key, "bottles", result[key].bottleKB, "KB; all three complete (median)", result[key].medianBottlesCompleteMs, "ms; files:", runs[0].files.map(f => `${f.url.split("/").pop()} ${f.kb}KB`).join(", "));
    }
    mkdirSync(new URL("measurements/", OUT), { recursive: true });
    writeFileSync(new URL(`measurements/hero-${phase}.json`, OUT), JSON.stringify(result, null, 1));
  }

  if (mode === "early") {
    // The audit's H15 moment: about 2 s into a fresh 4G load at 390x844 @2x, EN and SW.
    for (const lang of ["en", "sw"]) {
      const ctx = await context(browser, [390, 844, 2, true]);
      await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, lang);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Network.emulateNetworkConditions", FOURG);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const start = Date.now();
      const nav = page.goto(BASE + (lang === "sw" ? "/sw" : "/"), { waitUntil: "load", timeout: 120000 });
      await page.waitForSelector(".showroom-stand-product img", { timeout: 60000 });
      await new Promise(r => setTimeout(r, Math.max(0, 2000 - (Date.now() - start))));
      const state = await page.evaluate(() => [...document.querySelectorAll(".showroom-stand-product img")].map(i => ({ src: i.currentSrc.split("/").pop(), complete: i.complete && i.naturalWidth > 0 })));
      await page.screenshot({ path: fileURLToPath(new URL(`${phase}/early-2s-${lang}-390x844@2x.png`, OUT)) });
      console.log(lang, Date.now() - start, "ms", JSON.stringify(state));
      await nav.catch(() => {});
      await ctx.close();
    }
  }

  if (mode === "shots") {
    const boxes = {};
    for (const size of SIZES) {
      const key = `${size[0]}x${size[1]}@${size[2]}x`;
      const ctx = await context(browser, size, true);
      const page = await ctx.newPage();
      await page.goto(BASE + "/", { waitUntil: "load" });
      await page.waitForFunction(() => window.__bottlesDone, null, { timeout: 60000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1200);
      boxes[key] = await stands(page);
      mkdirSync(new URL(`${phase}/compare/`, OUT), { recursive: true });
      await page.screenshot({ path: fileURLToPath(new URL(`${phase}/compare/hero-${key}.png`, OUT)), animations: "disabled" });
      await ctx.close();
    }
    writeFileSync(new URL(`measurements/hero-boxes-${phase}.json`, OUT), JSON.stringify(boxes, null, 1));
    console.log("shots", Object.keys(boxes).length);
  }
} finally {
  await browser.close();
}
