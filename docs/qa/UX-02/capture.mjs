// UX-02: Kiswahili storefront check. Read-only: GET page loads, a client-only
// (localStorage) add-to-cart to populate the drawer, opening the drawer. No sign-in,
// no form submission, no database writes.
// Usage (repo root, with `npx next dev -p 3005` running): node docs/qa/UX-02/capture.mjs
// bypassCSP: `next dev` needs eval, which the app CSP blocks (UX-01 DEF-1).
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// UX-02b opt-in settings (defaults reproduce the UX-02 run):
//   UX02_OUT=<folder>        write measurements.json and img/ there instead of docs/qa/UX-02/
//   UX02_PLAN="sw:390,430,768;en:390,430"   locales and widths
//   UX02_SHOTS=a.jpg,b.jpg   only write these image names (all measurements still taken)
//   UX02_BYPASS_CSP=0        enforce the app CSP (production server; dev needs the bypass)
const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.UX02_BASE ?? "http://localhost:3005";
const OUT = process.env.UX02_OUT ? resolve(process.env.UX02_OUT) : HERE;
const IMG = join(OUT, "img");
mkdirSync(IMG, { recursive: true });
const MAX_IMG = 300 * 1024;
const H = { 390: 844, 430: 932, 768: 1024, 1440: 900 };
const PLAN = process.env.UX02_PLAN
  ? Object.fromEntries(process.env.UX02_PLAN.split(";").map((p) => { const [loc, ws] = p.split(":"); return [loc.trim(), ws.split(",").map(Number)]; }))
  : { sw: [390, 768, 1440], en: [390, 1440] };
const SHOTS = process.env.UX02_SHOTS ? new Set(process.env.UX02_SHOTS.split(",").filter(Boolean)) : null;
const BYPASS = process.env.UX02_BYPASS_CSP !== "0";
// The sold-out pill's real class string, read from source so the simulation tracks the component.
const SOLD_OUT_CLASS = readFileSync(join(HERE, "..", "..", "..", "src", "components", "product", "ProductCard.tsx"), "utf8")
  .match(/!product\.inStock && \(\s*<span className="([^"]+)"/)?.[1];
const pre = (loc) => (loc === "sw" ? "/sw" : "");
// UX02_ONLY=sw-768 re-captures one locale/width and merges it into the existing measurements.json.
const ONLY = process.env.UX02_ONLY ?? "";
const out = { base: BASE, capturedAt: new Date().toISOString(), bypassCSP: BYPASS, soldOutClass: SOLD_OUT_CLASS, images: [], pages: {} };

/** Element/region screenshot -> JPEG q72 (mozjpeg), shortened until it is under 300 KB. */
async function shot(page, name, { selector, maxScreens = 1.5 } = {}) {
  if (SHOTS && !SHOTS.has(name)) return null;
  const vw = page.viewportSize();
  let box;
  if (selector) {
    const el = page.locator(selector).first();
    if (!(await el.count())) return null;
    await el.scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(500);
    const b = await el.evaluate((e) => { const r = e.getBoundingClientRect(); return { y: r.top + scrollY, h: r.height }; });
    box = { x: 0, y: Math.max(0, Math.round(b.y)), width: vw.width, height: Math.round(b.h) };
    // At scroll 0 the sticky header sits at the page top, not over this region (UX-02 artefact).
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(250);
  } else box = { x: 0, y: 0, width: vw.width, height: Math.round(vw.height * maxScreens) };
  box.height = Math.min(box.height, Math.round(vw.height * maxScreens));
  let buf;
  for (let h = box.height; h >= 200; h = Math.round(h * 0.8)) {
    const png = await page.screenshot({ fullPage: true, clip: { ...box, height: h } });
    buf = await sharp(png).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
    if (buf.length <= MAX_IMG) { box.height = h; break; }
  }
  writeFileSync(join(IMG, name), buf);
  out.images.push({ file: `img/${name}`, kb: Math.round(buf.length / 1024), w: box.width, h: box.height, y: box.y });
  return name;
}

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 90_000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(1000);
}
async function revealAll(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => Math.round(innerHeight * 0.6));
  for (let y = 0; y < h; y += step) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(700);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
}

/** Visible text + accessible attributes, for EN/SW comparison. */
const texts = (page) => page.evaluate(() => {
  const set = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.replace(/\s+/g, " ").trim();
    const el = n.parentElement;
    // Skip width-reserver alternates (StableText: visibility hidden + aria-hidden).
    if (t.length < 2 || !el || el.closest("script,style,noscript,[hidden],[aria-hidden=true]") || getComputedStyle(el).visibility === "hidden" || !el.getClientRects().length) continue;
    set.add(t);
  }
  for (const el of document.querySelectorAll("[aria-label],[placeholder],img[alt],[title]")) {
    if (el.closest("[aria-hidden=true]")) continue;
    for (const a of ["aria-label", "placeholder", "alt", "title"]) { const v = el.getAttribute(a)?.trim(); if (v && v.length > 1) set.add(`@${a}: ${v}`); }
  }
  const names = new Set([...document.querySelectorAll("article h3, .showroom-shelf-card h3, h1, .logoloop img")].map((e) => (e.textContent || e.getAttribute("alt") || "").trim()));
  return { all: [...set], productOrBrandNames: [...names].filter(Boolean) };
});

/** Layout facts for elements whose length differs by language. */
const layout = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  // Visible text nodes only (ignores StableText alternates and icons), lines = distinct line tops.
  const vis = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), out = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) { const p = n.parentElement; if (n.textContent.trim() && !p.closest("[aria-hidden=true]") && getComputedStyle(p).visibility !== "hidden") out.push(n); } return out; };
  const lines = (el) => { const tops = new Set(); for (const n of vis(el)) { const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top / 4)); } return tops.size; };
  const facts = (sel, limit = 12) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).slice(0, limit).map((e) => {
    const b = e.getBoundingClientRect();
    return { text: vis(e).map((n) => n.textContent).join(" ").replace(/\s+/g, " ").trim().slice(0, 60), w: Math.round(b.width), h: Math.round(b.height), lines: lines(e),
      clipped: e.scrollWidth > e.clientWidth + 1 || b.right > vw + 1 || b.left < -1 };
  });
  const clippedAnywhere = [...document.querySelectorAll("a,button,h1,h2,h3,p,span,label,li,dt,dd")].filter((e) => {
    if (!e.getClientRects().length) return false;
    const cs = getComputedStyle(e);
    if (cs.overflow === "visible" && cs.textOverflow !== "ellipsis") return false;
    return e.scrollWidth > e.clientWidth + 1 && e.textContent.trim() && !e.closest(".logoloop, .showroom-shelf-rail, .filter-tabs, [data-qa-anchor=shop-filters], .slide-over");
  }).slice(0, 10).map((e) => e.textContent.replace(/\s+/g, " ").trim().slice(0, 60));
  return {
    lang: document.documentElement.lang, overflowX: document.documentElement.scrollWidth > vw,
    nav: facts(".showroom-nav-link"), h1: facts("h1", 2),
    heroActions: facts(".showroom-hero .showroom-actions a", 3),
    needsTiles: facts("#shop-by-need h3", 6), needsCtas: facts("#shop-by-need a span, #shop-by-need .showroom-need-cta", 6),
    sectionHeadings: facts(".showroom-section-heading h2, .showroom-needs-intro h2, .showroom-ordering h2", 8),
    buttons: facts("main .showroom-button, main button.min-h-14, main [data-qa-anchor] button, .slide-over-panel a, .slide-over-panel button", 12),
    filterTabs: facts("[data-qa-anchor=shop-filters] [role=tab], [data-qa-anchor=shop-filters] button", 12),
    sortTrigger: facts("[data-qa-anchor=shop-sort] button", 1),
    clippedAnywhere,
  };
});

/** Product-card badges (ProductCard.tsx:39-48) and product-page badges (ProductView.tsx:107-113). */
const badges = (page) => page.evaluate(() => {
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top))).size; };
  const card = [...document.querySelectorAll("article")].map((a) => {
    const row = a.querySelector(":scope > div.pointer-events-none");
    const spans = row ? [...row.querySelectorAll(":scope > span")].filter((s) => s.textContent.trim()) : [];
    if (!spans.length) return null;
    const ab = a.getBoundingClientRect(), rb = row.getBoundingClientRect();
    const [b, other] = spans, bb = b.getBoundingClientRect(), ob = other?.getBoundingClientRect();
    return { text: b.textContent.trim(), badgeW: Math.round(bb.width), badgeH: Math.round(bb.height), lines: lines(b), cardW: Math.round(ab.width), rowW: Math.round(rb.width),
      pctOfCard: Math.round((bb.width / ab.width) * 100), clipped: bb.right > ab.right - 1 || b.scrollWidth > b.clientWidth + 1,
      secondPill: other ? { text: other.textContent.trim(), w: Math.round(ob.width), overlaps: ob.left < bb.right && ob.top < bb.bottom && ob.bottom > bb.top } : null };
  }).filter(Boolean);
  const h1 = document.querySelector("main h1");
  const pdp = h1 ? [...(h1.parentElement?.querySelectorAll("span.rounded-full.bg-slate-900") ?? [])].map((b) => {
    const bb = b.getBoundingClientRect(), cb = b.parentElement.getBoundingClientRect();
    return { text: b.textContent.trim(), badgeW: Math.round(bb.width), badgeH: Math.round(bb.height), lines: lines(b), containerW: Math.round(cb.width), clipped: bb.right > cb.right + 1 };
  }) : [];
  return { card, pdp };
});

/**
 * DOM SIMULATION (not live data): on the first badged card, append the real sold-out pill
 * (ProductCard.tsx:50-53 classes, dictionary product.soldOut), measure, then swap the badge
 * text to the Featured label (labels.ts) and measure. Restores the card afterwards.
 */
const simulateBadges = (page, labels) => page.evaluate(({ soldOut, featured, cls }) => {
  const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top))).size; };
  const art = [...document.querySelectorAll("main article")].find((a) => a.querySelector(":scope > div.pointer-events-none > span")?.textContent.trim());
  if (!art) return null;
  art.setAttribute("data-ux02-sim", "1");
  const row = art.querySelector(":scope > div.pointer-events-none"), badge = row.querySelector(":scope > span");
  const original = badge.textContent;
  const pill = document.createElement("span");
  pill.className = cls ?? "rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-black tracking-widest text-slate-500 uppercase ring-1 ring-slate-200";
  pill.textContent = soldOut;
  row.appendChild(pill);
  const ab = art.getBoundingClientRect(), bb = badge.getBoundingClientRect(), pb = pill.getBoundingClientRect(), rb = row.getBoundingClientRect();
  const withSoldOut = { badge: { text: original, w: Math.round(bb.width), h: Math.round(bb.height), lines: lines(badge) }, pill: { text: soldOut, w: Math.round(pb.width), h: Math.round(pb.height), lines: lines(pill) },
    rowW: Math.round(rb.width), pillRightPastCard: Math.round(pb.right - ab.right), pillPastRow: Math.round(pb.right - rb.right),
    // Overlap needs both axes: with flex-wrap the pill may sit on a second row.
    overlap: pb.left < bb.right - 0.5 && pb.right > bb.left + 0.5 && pb.top < bb.bottom - 0.5 && pb.bottom > bb.top + 0.5,
    pillWrappedToSecondRow: pb.top >= bb.bottom - 0.5, badgeRightPastCard: Math.round(bb.right - ab.right) };
  const result = { simulated: true, withSoldOut }; // the pill stays for the card screenshot; the page is reloaded next
  badge.textContent = featured;
  const fb = badge.getBoundingClientRect();
  result.featured = { text: featured, w: Math.round(fb.width), lines: lines(badge), pctOfCard: Math.round((fb.width / ab.width) * 100) };
  badge.textContent = original;
  return result;
}, labels);

const kitchen = (page) => page.evaluate(() => {
  const tile = document.querySelector('#shop-by-need a[href*="need=kitchen"]');
  const foot = document.querySelector('footer a[href*="need=kitchen"]');
  const tabs = [...document.querySelectorAll("[data-qa-anchor=shop-filters] [role=tab], [data-qa-anchor=shop-filters] button")].map((e) => e.textContent.replace(/\s+/g, " ").trim());
  return { tile: tile ? { text: tile.querySelector("h3")?.textContent.trim() ?? tile.textContent.trim().slice(0, 60), href: tile.getAttribute("href") } : null,
    footer: foot ? { text: foot.textContent.trim(), href: foot.getAttribute("href") } : null, filterTabs: tabs, h1: document.querySelector("main h1")?.textContent.trim() ?? null,
    productCards: document.querySelectorAll("main article").length };
});

const browser = await chromium.launch();
try {
  // Warm the dev compiler.
  { const p = await (await browser.newContext({ bypassCSP: BYPASS })).newPage(); for (const r of ["/", "/sw", "/shop", "/sw/shop"]) await p.goto(BASE + r, { timeout: 180_000 }).catch(() => {}); await p.close(); }
  let slug = null;
  for (const loc of ["sw", "en"]) for (const w of PLAN[loc]) {
    if (ONLY && ONLY !== `${loc}-${w}`) continue;
    if (ONLY && !slug) slug = JSON.parse(readFileSync(join(OUT, "measurements.json"), "utf8")).pages["sw-390"]?.productSlug ?? null;
    const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 1, bypassCSP: BYPASS });
    await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}${new URL(page.url()).search}: ${String(e).slice(0, 140)}`));
    // React hydration mismatch (#418) may surface as a console error rather than a pageerror.
    page.on("console", (m) => { if (m.type() === "error" && /#418|hydrat/i.test(m.text())) errors.push(`console ${new URL(page.url()).pathname}${new URL(page.url()).search}: ${m.text().slice(0, 140)}`); });
    const key = `${loc}-${w}`, rec = (out.pages[key] = { errors });
    const go = async (path) => { await page.goto(BASE + pre(loc) + path, { waitUntil: "domcontentloaded", timeout: 120_000 }); await settle(page); };

    await go("/"); await revealAll(page);
    rec.home = { layout: await layout(page), kitchen: await kitchen(page), texts: await texts(page),
      shots: [await shot(page, `${key}-home-hero.jpg`, { maxScreens: 1 }), await shot(page, `${key}-home-needs.jpg`, { selector: "#shop-by-need" }),
        await shot(page, `${key}-home-shelf.jpg`, { selector: "#featured-products", maxScreens: 1 }), await shot(page, `${key}-home-footer.jpg`, { selector: "footer.showroom-footer", maxScreens: 1 })] };

    await go("/shop"); await revealAll(page);
    rec.shop = { layout: await layout(page), kitchen: await kitchen(page), badges: await badges(page), texts: await texts(page), shots: [await shot(page, `${key}-shop.jpg`)] };
    // Simulation runs after the real capture; the page is reloaded before anything else is measured.
    rec.badgeSimulation = await simulateBadges(page, { ...(loc === "sw" ? { soldOut: "Imeisha", featured: "Imechaguliwa" } : { soldOut: "Sold out", featured: "Featured" }), cls: SOLD_OUT_CLASS });
    if (rec.badgeSimulation && w === 390 && (!SHOTS || SHOTS.has(`${key}-SIMULATED-badge-soldout.jpg`))) {
      const card = page.locator("[data-ux02-sim]");
      await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
      const png = await card.screenshot();
      const buf = await sharp(png).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
      writeFileSync(join(IMG, `${key}-SIMULATED-badge-soldout.jpg`), buf);
      out.images.push({ file: `img/${key}-SIMULATED-badge-soldout.jpg`, kb: Math.round(buf.length / 1024), simulated: true });
    }
    if (!slug) slug = await page.evaluate(() => {
      const a = [...document.querySelectorAll("main article")].find((x) => /inayouzwa|best seller/i.test(x.querySelector(":scope > div.pointer-events-none")?.textContent ?? ""));
      return a?.querySelector("h3 a")?.getAttribute("href")?.split("/product/")[1] ?? null;
    });
    if (rec.shop.kitchen.filterTabs.some((t) => /jikoni|kitchen/i.test(t))) {
      await go("/shop?need=kitchen"); await revealAll(page);
      rec.kitchenShop = { layout: await layout(page), kitchen: await kitchen(page), badges: await badges(page), texts: await texts(page), shots: [await shot(page, `${key}-shop-kitchen.jpg`)] };
    } else rec.kitchenShop = { offered: false };

    rec.productSlug = slug;
    if (slug) {
      await go(`/product/${slug}`); await revealAll(page);
      rec.product = { layout: await layout(page), badges: await badges(page), texts: await texts(page),
        shots: [await shot(page, `${key}-product.jpg`), await shot(page, `${key}-product-related.jpg`, { selector: "section.shell.pt-4", maxScreens: 1 })] };
      const add = page.getByRole("button", { name: /add to cart|weka kikapuni|ongeza/i }).first();
      rec.addButtonFound = (await add.count()) > 0;
      if (await add.count()) {
        // Dev-server hydration occasionally fails (SyntaxError chunk); one reload, then record.
        try { await add.click({ timeout: 20_000 }); }
        catch { rec.addRetriedAfterReload = true; await page.reload(); await settle(page); await add.click({ timeout: 30_000 }).catch(() => { rec.addFailed = true; }); }
        await page.waitForTimeout(700);
      }
      if (await page.locator("dialog.slide-over[open]").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(600); }
      await page.locator('[data-qa-anchor="cart"]').first().click();
      await page.waitForTimeout(900);
      rec.cart = { layout: await layout(page), texts: await texts(page), shots: [await shot(page, `${key}-cart-drawer.jpg`, { maxScreens: 1 })] };
    }
    await ctx.close();
    console.log(`captured ${key}`);
  }
} finally {
  await browser.close();
  if (ONLY) {
    const prev = JSON.parse(readFileSync(join(OUT, "measurements.json"), "utf8"));
    for (const r of Object.values(out.pages[ONLY] ?? {})) if (r && typeof r === "object" && r.texts) r.texts = { count: r.texts.all.length };
    prev.pages[ONLY] = { ...out.pages[ONLY], retakenAt: out.capturedAt };
    prev.images = prev.images.filter((i) => !i.file.startsWith(`img/${ONLY}-`)).concat(out.images);
    prev.totalKb = prev.images.reduce((s, i) => s + i.kb, 0);
    writeFileSync(join(OUT, "measurements.json"), JSON.stringify(prev, null, 1));
    console.log(`merged ${ONLY}: images now ${prev.images.length}, total KB ${prev.totalKb}`);
    process.exit(0);
  }
  // Compact EN/SW text comparison: strings on a /sw page that are identical on its /en counterpart.
  out.sharedWithEn = {};
  for (const w of [390, 1440]) for (const route of ["home", "shop", "kitchenShop", "product", "cart"]) {
    const sw = out.pages[`sw-${w}`]?.[route]?.texts, en = out.pages[`en-${w}`]?.[route]?.texts;
    if (!sw || !en) continue;
    const names = new Set([...sw.productOrBrandNames, ...en.productOrBrandNames]);
    const enSet = new Set(en.all);
    out.sharedWithEn[`${route}-${w}`] = sw.all.filter((t) => enSet.has(t) && !names.has(t) && !names.has(t.replace(/^@\w+: /, "")) && !/^[\d\s.,·%:TShMLKGltrx×-]+$/i.test(t));
  }
  for (const p of Object.values(out.pages)) for (const r of Object.values(p)) if (r && typeof r === "object" && r.texts) r.texts = { count: r.texts.all.length };
  out.totalKb = out.images.reduce((s, i) => s + i.kb, 0);
  writeFileSync(join(OUT, "measurements.json"), JSON.stringify(out, null, 1));
  console.log(`images: ${out.images.length}, total KB: ${out.totalKb}, max KB: ${Math.max(...out.images.map((i) => i.kb))}`);
}
