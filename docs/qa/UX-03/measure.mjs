// UX-03: do three CONTENT-08 Kiswahili strings still fit? Read-only against a local production
// server (`next start`), CSP enforced. GET loads, opening/closing the sort menu (Escape), no writes.
//   1. Personal care tile heading  "Kunawa mikono na usafi wa mwili"  (31)
//   2. Housekeeping tile CTA        "Nunua za usafi wa nyumba"        (24)
//   3. Shop sort label              "Zinazouzwa zaidi kwanza"         (23)
// Usage (repo root, server on :3005): node docs/qa/UX-03/measure.mjs
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.UX03_BASE ?? "http://localhost:3005";
const OUT = process.env.UX03_OUT ?? dirname(fileURLToPath(import.meta.url));
mkdirSync(join(OUT, "img"), { recursive: true });
const H = { 390: 844, 430: 932, 768: 1024, 1024: 768, 1440: 900 };
const WIDTHS = (process.env.UX03_WIDTHS ?? "390,430,768,900,1024,1100,1199,1280,1440,1920,3440").split(",").map(Number);
const SHOTS = new Set((process.env.UX03_SHOTS ?? "sw-390-needs,sw-1024-needs,en-1024-needs,sw-1440-shop-sort").split(",").filter(Boolean));
const pre = (loc) => (loc === "sw" ? "/sw" : "");
const out = { base: BASE, capturedAt: new Date().toISOString(), csp: "enforced", images: [], cases: {} };

/** Tile text (Range line boxes) vs cut-out <img> boxes, plus the words on each line. */
const tiles = () => [...document.querySelectorAll("#shop-by-need .showroom-need-tile")].map((tile) => {
  const theme = [...tile.classList].find((c) => c.startsWith("showroom-need-") && c !== "showroom-need-tile")?.replace("showroom-need-", "");
  const imgs = [...tile.querySelectorAll(".showroom-tile-art img")].map((i) => i.getBoundingClientRect());
  const rects = (el) => { const r = document.createRange(); r.selectNodeContents(el); return [...r.getClientRects()].filter((q) => q.width > 1); };
  const lineWords = (el) => { // group words by their line top
    const lines = new Map();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      for (const m of n.textContent.matchAll(/\S+/g)) {
        const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
        const top = Math.round(r.getBoundingClientRect().top / 4);
        lines.set(top, [...(lines.get(top) ?? []), m[0]]);
      }
    }
    return [...lines.entries()].sort((a, b) => a[0] - b[0]).map(([, w]) => w.join(" "));
  };
  const part = (el) => {
    if (!el) return null;
    let worst = null;
    for (const t of rects(el)) for (const i of imgs) {
      const w = Math.min(t.right, i.right) - Math.max(t.left, i.left), h = Math.min(t.bottom, i.bottom) - Math.max(t.top, i.top);
      if (w > 0 && h > 0 && (!worst || w * h > worst.w * worst.h)) worst = { w: Math.round(w), h: Math.round(h) };
    }
    const b = el.getBoundingClientRect(), tb = tile.getBoundingClientRect();
    return { text: el.textContent.replace(/\s+/g, " ").trim(), lines: lineWords(el), lineCount: lineWords(el).length, w: Math.round(b.width), h: Math.round(b.height),
      fontPx: parseFloat(getComputedStyle(el).fontSize), clipped: el.scrollWidth > el.clientWidth + 1 || b.right > tb.right + 0.5 || b.bottom > tb.bottom + 0.5,
      overlapsImageBox: worst ? `${worst.w}x${worst.h}px` : null };
  };
  const cta = tile.querySelector(".showroom-tile-link");
  const arrow = cta.querySelector("svg").getBoundingClientRect();
  const walker = document.createTreeWalker(cta, NodeFilter.SHOW_TEXT);
  let last = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of node.textContent.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, match.index); range.setEnd(node, match.index + match[0].length);
      last = range.getBoundingClientRect();
    }
  }
  const arrowCenter = (arrow.top + arrow.bottom) / 2;
  const arrowOnLastLine = !!last && arrowCenter >= last.top && arrowCenter <= last.bottom;
  const tb = tile.getBoundingClientRect();
  return { theme, arrowOnLastLine, tileW: Math.round(tb.width), tileH: Math.round(tb.height), eyebrow: part(tile.querySelector(".showroom-tile-copy > span")), heading: part(tile.querySelector("h3")),
    brands: part(tile.querySelector(".showroom-tile-copy > p")), cta: part(tile.querySelector(".showroom-tile-link")) };
});

/** Sort control: trigger, label clipping, row fit, and the open options list. */
const sortFacts = () => {
  const wrap = document.querySelector("[data-qa-anchor=shop-sort]"), filters = document.querySelector("[data-qa-anchor=shop-filters]");
  const trig = wrap?.querySelector("button");
  if (!trig) return null;
  const row = wrap.parentElement, rb = row.getBoundingClientRect(), wb = wrap.getBoundingClientRect(), tb = trig.getBoundingClientRect(), fb = filters.getBoundingClientRect();
  const labelEl = [...trig.querySelectorAll("span")].find((s) => s.textContent.trim() && getComputedStyle(s).visibility !== "hidden" && !s.closest("[aria-hidden=true]")) ?? trig;
  const lb = labelEl.getBoundingClientRect();
  const strip = filters.querySelector(".filter-tabs-scroll");
  return { label: labelEl.textContent.trim(), triggerW: Math.round(tb.width), triggerH: Math.round(tb.height), labelW: Math.round(lb.width),
    labelClipped: labelEl.scrollWidth > labelEl.clientWidth + 1 || lb.right > tb.right - 8, labelEllipsis: getComputedStyle(labelEl).textOverflow === "ellipsis" && labelEl.scrollWidth > labelEl.clientWidth + 1,
    labelLines: (() => { const r = document.createRange(); r.selectNodeContents(labelEl); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4))).size; })(),
    sameRowAsFilters: Math.abs(wb.top - fb.top) < 12, rowW: Math.round(rb.width), sortRight: Math.round(wb.right), rowRight: Math.round(rb.right), fitsRow: wb.right <= rb.right + 0.5 && wb.left >= rb.left - 0.5,
    filterStripVisibleW: strip ? strip.clientWidth : null, filterStripScrollW: strip ? strip.scrollWidth : null, overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth };
};

// Measure the option's label span only: each option also holds a check-mark SVG (GlideSelect.tsx:183)
// whose box sits at a different height and would be miscounted as a second line.
const options = () => [...document.querySelectorAll("[role=option]")].filter((o) => o.getClientRects().length).map((o) => {
  const name = o.querySelector(".glide-select__name") ?? o;
  const b = o.getBoundingClientRect(), nb = name.getBoundingClientRect(), lb = o.parentElement.getBoundingClientRect();
  const lines = (() => { const r = document.createRange(); r.selectNodeContents(name); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4))).size; })();
  return { text: name.textContent.replace(/\s+/g, " ").trim(), w: Math.round(b.width), labelW: Math.round(nb.width), lines,
    clipped: name.scrollWidth > name.clientWidth + 1 || nb.right > b.right + 0.5 || b.right > innerWidth, listW: Math.round(lb.width) };
});

async function jpeg(page, name, clip) {
  if (!SHOTS.has(name)) return;
  const buf = await sharp(await page.screenshot({ fullPage: true, clip })).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
  if (buf.length >= 150000) throw new Error("Screenshot exceeds 150 KB: " + name);
  writeFileSync(join(OUT, "img", `${name}.jpg`), buf);
  out.images.push({ file: `img/${name}.jpg`, kb: Math.round(buf.length / 1024), ...clip });
}

const browser = await chromium.launch();
try {
  for (const loc of ["sw", "en"]) for (const w of WIDTHS) {
    const key = `${loc}-${w}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: H[w] ?? 900 }, deviceScaleFactor: 1 });
    await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}: ${String(e).slice(0, 140)}`));
    page.on("console", (m) => { if (m.type() === "error" && /#418|hydrat/i.test(m.text())) errors.push(`console ${new URL(page.url()).pathname}: ${m.text().slice(0, 140)}`); });
    const rec = (out.cases[key] = { errors });
    // Home: tiles (reveal on scroll first, then measure at scroll 0).
    await page.goto(`${BASE}${pre(loc)}/`, { waitUntil: "networkidle", timeout: 120_000 });
    const hgt = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < hgt; y += 500) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(90); }
    await page.locator("#shop-by-need").scrollIntoViewIfNeeded(); await page.waitForTimeout(700);
    rec.homeOverflowX = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    rec.tiles = await page.evaluate(tiles);
    const grid = await page.locator("#shop-by-need .showroom-need-tiles").evaluate((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), h: Math.round(r.height) }; });
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(250);
    await jpeg(page, `${key}-needs`, { x: 0, y: Math.max(0, grid.y - 8), width: w, height: Math.min(grid.h + 16, 1500) });
    // Shop: sort control and its options.
    await page.goto(`${BASE}${pre(loc)}/shop`, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForTimeout(600);
    rec.sort = await page.evaluate(sortFacts);
    const row = await page.locator("[data-qa-anchor=shop-sort]").evaluate((e) => { const r = e.parentElement.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), h: Math.round(r.height) }; });
    const trig = page.locator("[data-qa-anchor=shop-sort] button").first();
    await trig.click(); await page.waitForTimeout(400);
    rec.sortOptions = await page.evaluate(options);
    // Shot with the menu open: shows the trigger label and every option label at once.
    await jpeg(page, `${key}-shop-sort`, { x: 0, y: Math.max(0, row.y - 120), width: w, height: Math.min(row.h + 360, 640) });
    await page.keyboard.press("Escape"); await page.waitForTimeout(250);
    await ctx.close();
    console.log(`measured ${key}`);
  }
} finally {
  await browser.close();
  writeFileSync(join(OUT, "raw.json"), JSON.stringify(out, null, 1));
}
