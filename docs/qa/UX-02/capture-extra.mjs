// UX-02 supplement (read-only, same rules as capture.mjs): re-takes the cart drawer as a
// VIEWPORT screenshot (a full-page clip re-lays-out the open modal), and measures the
// announcement bar and the "Shop by need" tile text against the tile cut-outs.
// Merges into measurements.json. Usage: node docs/qa/UX-02/capture-extra.mjs
import { chromium } from "playwright";
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// UX-02b opt-in settings (defaults reproduce the UX-02 run):
//   UX02_OUT=<folder>   read/merge measurements.json there
//   UX02_EXTRA_KEYS=sw-390,sw-430,en-390,...  measure these, without cart screenshots
//   UX02_BYPASS_CSP=0   enforce the app CSP (production server)
const BASE = process.env.UX02_BASE ?? "http://localhost:3005";
const OUT = process.env.UX02_OUT ? resolve(process.env.UX02_OUT) : dirname(fileURLToPath(import.meta.url));
const BYPASS = process.env.UX02_BYPASS_CSP !== "0";
const H = { 390: 844, 430: 932, 768: 1024, 1440: 900 };
const KEYS = process.env.UX02_EXTRA_KEYS
  ? process.env.UX02_EXTRA_KEYS.split(",").filter(Boolean).map((k) => { const [loc, w] = k.split("-"); return [loc, Number(w), false]; })
  : [["sw", 390, true], ["sw", 768, true], ["sw", 1440, true], ["en", 390, true], ["en", 768, false], ["en", 1440, true]];
const data = JSON.parse(readFileSync(join(OUT, "measurements.json"), "utf8"));
const slug = data.pages["sw-390"].productSlug;
const pre = (loc) => (loc === "sw" ? "/sw" : "");

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 90_000 }).catch(() => {});
  await page.waitForTimeout(1000);
}

const announcement = (page) => page.evaluate(() => {
  const bar = document.querySelector(".showroom-utility .showroom-wrap");
  if (!bar) return null;
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4))).size; };
  const items = [...bar.querySelectorAll("p, div > span > span:not([aria-hidden])")].filter((e) => e.getClientRects().length && e.textContent.trim());
  const bb = bar.getBoundingClientRect();
  return { barH: Math.round(bb.height), contentH: bar.scrollHeight, clippedVertically: bar.scrollHeight > bar.clientHeight + 1,
    items: items.map((e) => { const b = e.getBoundingClientRect(); return { text: e.textContent.trim(), w: Math.round(b.width), h: Math.round(b.height), lines: lines(e), top: Math.round(b.top - bb.top), bottomPastBar: Math.round(b.bottom - bb.bottom) }; }) };
});

/** Text line boxes (Range rects) of each tile's copy vs the tile's cut-out <img> boxes. */
const tiles = (page) => page.evaluate(() => {
  const textRects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((q) => q.width > 1); };
  return [...document.querySelectorAll("#shop-by-need .showroom-need-tile")].map((tile) => {
    const imgs = [...tile.querySelectorAll(".showroom-tile-art img")].map((i) => i.getBoundingClientRect());
    const parts = { eyebrow: tile.querySelector(".showroom-tile-copy > span"), heading: tile.querySelector("h3"), brands: tile.querySelector(".showroom-tile-copy > p"), cta: tile.querySelector(".showroom-tile-link") };
    // `title` keeps the heading text; `heading` below holds its measurements (UX-02 overwrote the text).
    const out = { title: parts.heading.textContent.trim(), tileW: Math.round(tile.getBoundingClientRect().width) };
    for (const [k, el] of Object.entries(parts)) {
      if (!el) continue;
      let worst = { w: 0, h: 0 };
      for (const t of textRects(el)) for (const i of imgs) {
        const w = Math.min(t.right, i.right) - Math.max(t.left, i.left), h = Math.min(t.bottom, i.bottom) - Math.max(t.top, i.top);
        if (w > 0 && h > 0 && w * h > worst.w * worst.h) worst = { w: Math.round(w), h: Math.round(h) };
      }
      out[k] = { lines: new Set(textRects(el).map((q) => Math.round(q.top / 4))).size, overlapsImageBox: worst.w > 0 ? `${worst.w}x${worst.h}px` : null };
    }
    return out;
  });
});

const drawer = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const panel = document.querySelector("dialog.slide-over .slide-over-panel");
  if (!panel) return null;
  const pb = panel.getBoundingClientRect();
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4))).size; };
  const items = [...panel.querySelectorAll("h2, a, button, p")].filter((e) => e.getClientRects().length && e.textContent.trim()).map((e) => {
    const b = e.getBoundingClientRect();
    return { text: e.textContent.replace(/\s+/g, " ").trim().slice(0, 70), w: Math.round(b.width), h: Math.round(b.height), lines: lines(e), clipped: e.scrollWidth > e.clientWidth + 1 || b.right > pb.right + 1 };
  });
  return { panel: [pb.x, pb.y, pb.width, pb.height].map(Math.round), vw, items };
});

const browser = await chromium.launch();
try {
  const only = (process.env.UX02_EXTRA_ONLY ?? "").split(",").filter(Boolean);
  for (const [loc, w, shoot] of KEYS) {
    const key = `${loc}-${w}`;
    if (only.length && !only.includes(key)) continue;
    const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 1, bypassCSP: BYPASS });
    await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}: ${String(e).slice(0, 140)}`));
    page.on("console", (m) => { if (m.type() === "error" && /#418|hydrat/i.test(m.text())) errors.push(`console ${new URL(page.url()).pathname}: ${m.text().slice(0, 140)}`); });
    const rec = (data.pages[key] ??= { measurementOnly: true });
    await page.goto(BASE + pre(loc) + "/", { waitUntil: "domcontentloaded", timeout: 120_000 }); await settle(page);
    rec.announcement = await announcement(page);
    if (!rec.announcement) { rec.homeReloaded = true; await page.reload(); await settle(page); rec.announcement = await announcement(page); }
    await page.locator("#shop-by-need").scrollIntoViewIfNeeded(); await page.waitForTimeout(900);
    rec.needsTileText = await tiles(page);
    if (shoot) {
      await page.goto(`${BASE}${pre(loc)}/product/${slug}`, { waitUntil: "domcontentloaded", timeout: 120_000 }); await settle(page);
      const add = page.getByRole("button", { name: /add to cart|weka kikapuni/i }).first();
      try { await add.click({ timeout: 20_000 }); } catch { await page.reload(); await settle(page); await add.click({ timeout: 30_000 }).catch(() => { rec.cartAddFailed = true; }); }
      await page.waitForTimeout(700);
      if (await page.locator("dialog.slide-over[open]").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(600); }
      await page.locator('[data-qa-anchor="cart"]').first().click();
      await page.waitForTimeout(900);
      rec.cartDrawer = await drawer(page);
      const buf = await sharp(await page.screenshot()).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
      const file = `img/${key}-cart-drawer.jpg`;
      writeFileSync(join(OUT, file), buf);
      data.images = data.images.filter((i) => i.file !== file).concat({ file, kb: Math.round(buf.length / 1024), w, h: H[w], viewport: true });
      if (rec.cart) delete rec.cart; // superseded: the full-page clip mis-rendered the open modal
    }
    rec.extraErrors = errors;
    await ctx.close();
    console.log(`extra ${key}`);
  }
} finally {
  await browser.close();
  data.totalKb = data.images.reduce((s, i) => s + i.kb, 0);
  data.extraCapturedAt = new Date().toISOString();
  writeFileSync(join(OUT, "measurements.json"), JSON.stringify(data, null, 1));
  console.log(`images ${data.images.length}, total KB ${data.totalKb}, max KB ${Math.max(...data.images.map((i) => i.kb))}`);
}
