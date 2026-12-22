// Home featured shelf and the error/404 tiles: slot sizes, downloads, positions, close-up shots.
//   node cutouts.mjs slots                  drawn size of each cut-out at many screen sizes
//   node cutouts.mjs run <before|after>     390@3x, 768@2x, 1440@2x: files downloaded, positions, shots
// LOCAL ONLY: aborts every request that is not 127.0.0.1:3403 or the local Supabase.
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");
const OUT = new URL("../", import.meta.url);
const file = p => fileURLToPath(new URL(p, OUT));
const [mode, phase = "before"] = process.argv.slice(2);
const wait = ms => new Promise(r => setTimeout(r, ms));
// Real pixel shape of each original (width / height): the drawn width under object-fit: contain.
const ASPECT = { "multix-5l": 737 / 1179, "ozone-15l": 298 / 690, "softi-500ml": 293 / 690, "chap-chap-750ml": 237 / 690, "quack-750ml": 272 / 690, "tashu-15l": 298 / 690 };
const cutout = /\/showroom\/(?:cutouts\/|hero\/)?(multix-5l|ozone-15l|softi-500ml|chap-chap-750ml|quack-750ml|tashu-15l)(?:-\d+)?\.webp/;

async function context(browser, [w, h, dpr], reduced = false) {
  const mobile = w < 1024;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  await ctx.route("**/*", route => [BASE, DB].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
  await ctx.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
  return ctx;
}

// Each cut-out image in a place: its box, its content box (minus padding), the drawn size, the file used.
const measure = (page, selector, aspects) => page.evaluate(([selector, aspects]) => [...document.querySelectorAll(selector)].map(img => {
  const src = (img.currentSrc || img.getAttribute("src")).replace(location.origin, "");
  const name = /(multix-5l|ozone-15l|softi-500ml|chap-chap-750ml|quack-750ml|tashu-15l)/.exec(src)[1];
  const r = img.getBoundingClientRect(); const s = getComputedStyle(img);
  const cw = r.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
  const ch = r.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
  const drawnW = Math.min(cw, ch * aspects[name]);
  const rail = img.closest(".showroom-shelf-rail");
  const offset = rail ? [rail.getBoundingClientRect().left - rail.scrollLeft, rail.getBoundingClientRect().top] : [0, -scrollY];
  return { name, src, box: [r.left - offset[0], r.top - offset[1], r.width, r.height].map(v => +v.toFixed(2)), drawn: [+drawnW.toFixed(1), +Math.min(ch, cw / aspects[name]).toFixed(1)], loading: img.loading, complete: img.complete && img.naturalWidth > 0, fit: s.objectFit, padding: s.padding };
}), [selector, aspects]);

// Streamed content is moved into place after load: re-find the element on every attempt.
async function bringIntoView(page, selector) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const ok = await page.evaluate(sel => { const el = document.querySelector(sel); if (!el || !el.isConnected || !el.getClientRects().length) return false; el.scrollIntoView({ block: "center" }); return true; }, selector).catch(() => false);
    if (ok) { await wait(600); return; }
    await wait(400);
  }
  throw new Error("Never visible: " + selector);
}
async function loadShelf(page) {
  const rail = page.locator(".showroom-shelf-rail");
  await bringIntoView(page, ".showroom-shelf-rail");
  // Lazy images in a sideways rail load as the rail scrolls: step to the end and back.
  for (let i = 0; i < 8; i++) { await rail.evaluate(el => el.scrollBy({ left: el.clientWidth * 0.6, behavior: "instant" })); await wait(250); }
  await page.waitForFunction(() => [...document.querySelectorAll(".showroom-shelf-image img")].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 30000 });
  await rail.evaluate(el => el.scrollTo({ left: 0, behavior: "instant" })); await wait(400);
}
async function loadTiles(page) {
  await bringIntoView(page, ".recovery-tiles");
  await page.waitForFunction(() => [...document.querySelectorAll(".recovery-tile img")].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 30000 });
}

const browser = await chromium.launch();
try {
  if (mode === "slots") {
    const rows = [];
    for (const w of [320, 360, 375, 390, 412, 430, 480, 540, 600, 601, 640, 700, 768, 820, 900, 901, 1024, 1100, 1200, 1280, 1366, 1440, 1536, 1680, 1920, 2560, 3440]) {
      for (const h of w <= 600 ? [700, 800, 932] : w < 1024 ? [700, 1024] : [800, 1200]) {
        // Reduced motion: the Home reveal animation scales cards in as they scroll into view,
        // which can measure a card mid-animation at 0 px. Wait until every image has a real size.
        const ctx = await context(browser, [w, h, 1], true);
        const page = await ctx.newPage();
        // Streamed content is moved into place after load, so re-find and re-check until stable.
        const stable = async (container, sel, n) => {
          for (let attempt = 0; attempt < 20; attempt++) {
            const ok = await page.evaluate(([container, sel, n]) => {
              document.querySelector(container)?.scrollIntoView({ block: "center" });
              const imgs = [...document.querySelectorAll(sel)];
              return imgs.length === n && imgs.every(i => i.isConnected && i.getBoundingClientRect().width > 20);
            }, [container, sel, n]).catch(() => false);
            if (ok) { await wait(300); return measure(page, sel, ASPECT); }
            await wait(400);
          }
          throw new Error(`Never stable: ${sel} at ${w}x${h}`);
        };
        await page.goto(BASE + "/", { waitUntil: "load" });
        const shelf = await stable(".showroom-shelf-rail", ".showroom-shelf-image img", 6);
        await page.goto(BASE + "/no-such-page", { waitUntil: "load" });
        const tiles = await stable(".recovery-tiles", ".recovery-tile img", 5);
        if (shelf.length !== 6 || tiles.length !== 5 || [...shelf, ...tiles].some(s => !(s.drawn[0] > 0))) throw new Error(`Incomplete layout at ${w}x${h}`);
        rows.push({ w, h, shelf: shelf.map(s => [s.name, s.drawn[0], s.drawn[1]]), tiles: tiles.map(s => [s.name, s.drawn[0], s.drawn[1]]) });
        await ctx.close();
      }
    }
    for (const r of rows) console.log(`${r.w}x${r.h}`.padEnd(10), "shelf", r.shelf.map(s => `${s[0].split("-")[0]} ${s[1]}`).join(" "), "| tiles", r.tiles.map(s => `${s[0].split("-")[0]} ${s[1]}`).join(" "));
    mkdirSync(file("measurements/"), { recursive: true });
    writeFileSync(file("measurements/cutout-slots.json"), JSON.stringify(rows, null, 1));
  }

  if (mode === "run") {
    const result = {};
    for (const size of [[390, 844, 3], [768, 1024, 2], [1440, 900, 2]]) {
      const key = `${size[0]}x${size[1]}@${size[2]}x`;
      const out = {};
      for (const [place, path, load, selector] of [["home", "/", loadShelf, ".showroom-shelf-image img"], ["404", "/no-such-page", loadTiles, ".recovery-tile img"]]) {
        const ctx = await context(browser, size);
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Network.enable");
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
        const req = {};
        cdp.on("Network.requestWillBeSent", e => { req[e.requestId] = { url: e.request.url.replace(BASE, "") }; });
        cdp.on("Network.loadingFinished", e => { if (req[e.requestId]) req[e.requestId].bytes = e.encodedDataLength; });
        const errors = [];
        page.on("console", m => { if (m.type() === "error" && !/404/.test(m.text())) errors.push(m.text().slice(0, 160)); });
        await page.goto(BASE + path, { waitUntil: "load" });
        await load(page);
        await wait(400);
        const images = await measure(page, selector, ASPECT);
        // The Surfex video's poster (960x540, no transparency) cannot take a srcset; record its slot.
        if (place === "home") out.surfexPosterSlot = await page.evaluate(() => {
          const v = document.querySelector(".showroom-surfex video, video[poster*='surfex-poster']");
          if (!v) return null;
          const r = v.getBoundingClientRect();
          return { css: [Math.round(r.width), Math.round(r.height)], poster: v.getAttribute("poster") };
        });
        const files = Object.values(req).filter(r => cutout.test(r.url)).map(r => ({ url: r.url, kb: +((r.bytes ?? 0) / 1024).toFixed(1) }));
        const placeFiles = new Set(images.map(i => i.src));
        out[place] = {
          images,
          placeKB: +files.filter(f => placeFiles.has(f.url)).reduce((s, f) => s + f.kb, 0).toFixed(1),
          allCutoutKB: +files.reduce((s, f) => s + f.kb, 0).toFixed(1),
          files, errors,
        };
        await ctx.close();
        // Close-up shots: reduced motion, no cache rules, everything loaded.
        const shotCtx = await context(browser, size, true);
        const shotPage = await shotCtx.newPage();
        await shotPage.goto(BASE + path, { waitUntil: "load" });
        await load(shotPage);
        await shotPage.evaluate(() => document.fonts.ready); await wait(500);
        mkdirSync(file(`${phase}/cutouts/`), { recursive: true });
        if (place === "home") {
          // The rail snaps after scrolling; let it settle so the shot is taken at a still position.
          const rail = shotPage.locator(".showroom-shelf-rail");
          await wait(900);
          await rail.screenshot({ path: file(`${phase}/cutouts/shelf-start-${key}.png`), animations: "disabled", timeout: 60000 });
          await rail.evaluate(el => el.scrollTo({ left: el.scrollWidth, behavior: "instant" })); await wait(1200);
          await rail.screenshot({ path: file(`${phase}/cutouts/shelf-end-${key}.png`), animations: "disabled", timeout: 60000 });
        } else {
          await shotPage.locator(".recovery-tiles").screenshot({ path: file(`${phase}/cutouts/tiles-${key}.png`), animations: "disabled" });
        }
        await shotCtx.close();
      }
      result[key] = out;
      console.log(key, "| shelf", out.home.placeKB, "KB:", out.home.images.map(i => i.src.split("/").pop()).join(", "), "| Home cut-outs total", out.home.allCutoutKB, "KB | 404 tiles", out["404"].placeKB, "KB:", out["404"].images.map(i => i.src.split("/").pop()).join(", "));
    }
    writeFileSync(file(`measurements/cutouts-${phase}.json`), JSON.stringify(result, null, 1));
  }
} finally {
  await browser.close();
}
