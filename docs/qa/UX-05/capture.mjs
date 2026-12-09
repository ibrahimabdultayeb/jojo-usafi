// UX-05 storefront audit capture. Read-only: GET loads, client-only add-to-cart (localStorage),
// no form submission, no sign-in. Usage (repo root, `next start -p 3017`): node docs/qa/UX-05/capture.mjs
// Env: UX05_BASE, UX05_WIDTHS="360,390", UX05_LOCALES="en,sw", UX05_PAGES="home,shop"
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.UX05_BASE ?? "http://localhost:3017";
const HERE = dirname(fileURLToPath(import.meta.url));
const TMP = join(HERE, "tmp"); mkdirSync(TMP, { recursive: true });
const WIDTHS = (process.env.UX05_WIDTHS ?? "360,390,768,1024,1280,1440,1920").split(",").map(Number);
const LOCALES = (process.env.UX05_LOCALES ?? "en,sw").split(",");
const ONLY = process.env.UX05_PAGES?.split(",");
const H = { 360: 780, 390: 844, 768: 1024, 1024: 768, 1280: 800, 1440: 900, 1920: 1080 };
const pre = (l) => (l === "sw" ? "/sw" : "");

/** Everything measured in the page. Returns findings; never throws. */
const AUDIT = () => {
  const vw = document.documentElement.clientWidth, vh = innerHeight, phone = vw <= 430;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !e.closest("[aria-hidden=true],[hidden],.sr-only,.logoloop,dialog:not([open])"); };
  const txt = (e) => (e.textContent || e.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const out = { vw, docOverflowX: document.documentElement.scrollWidth > vw, scrollH: document.documentElement.scrollHeight };
  // Elements poking out of the viewport (excluding intentional scrollers).
  out.pokesOut = [...document.querySelectorAll("body *")].filter((e) => vis(e) && !e.closest(".no-scrollbar,.showroom-shelf-rail,.logoloop,.filter-tabs-scroll,[class*=overflow-x],.showroom-scene,.showroom-canvas,.showroom-backdrop")).filter((e) => { const r = e.getBoundingClientRect(); return r.right > vw + 1 || r.left < -1; }).slice(0, 6).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 40)} "${txt(e)}" ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)}`);
  // Clipped text (own box too small).
  out.clipped = [...document.querySelectorAll("a,button,h1,h2,h3,p,span,label,li,td,th,dd,dt")].filter((e) => vis(e) && txt(e) && e.scrollWidth > e.clientWidth + 1 && ["hidden", "clip"].includes(getComputedStyle(e).overflowX) && getComputedStyle(e).textOverflow !== "ellipsis" && !e.closest(".logoloop,.filter-tabs-scroll,.no-scrollbar")).slice(0, 6).map((e) => `"${txt(e)}" sw${e.scrollWidth}>cw${e.clientWidth}`);
  // Tap targets under 44px on phones (interactive, visible, not inline-in-paragraph text links).
  if (phone) out.smallTargets = [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=radio],[role=tab]")].filter(vis).filter((e) => !e.closest("p,li > span") || e.tagName !== "A").map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ r }) => r.height < 43.5 || r.width < 43.5).filter(({ e }) => !(e.tagName === "A" && e.closest("p"))).slice(0, 12).map(({ e, r }) => `${e.tagName.toLowerCase()} "${txt(e)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  // Image aspect distortion.
  out.distorted = [...document.querySelectorAll("img")].filter((i) => vis(i) && i.naturalWidth > 20 && i.complete).filter((i) => { const r = i.getBoundingClientRect(); const fit = getComputedStyle(i).objectFit; if (fit && fit !== "fill") return false; const a = r.width / r.height, b = i.naturalWidth / i.naturalHeight; return Math.abs(a - b) / b > 0.06; }).slice(0, 5).map((i) => `${(i.getAttribute("src") || "").slice(-40)} box ${Math.round(i.getBoundingClientRect().width)}x${Math.round(i.getBoundingClientRect().height)} nat ${i.naturalWidth}x${i.naturalHeight}`);
  // Text over images (text boxes intersecting non-backdrop image boxes).
  const imgs = [...document.querySelectorAll("img")].filter((i) => vis(i) && !i.classList.contains("showroom-backdrop") && i.getBoundingClientRect().width > 30 && i.getBoundingClientRect().width < vw * 0.6 && !i.closest("a.loading-link.showroom-stand-product,.logoloop"));
  const hits = [];
  for (const el of document.querySelectorAll("h1,h2,h3,p,a,button,span,small,strong")) {
    if (!vis(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)) continue;
    const rr = document.createRange(); rr.selectNodeContents(el);
    for (const t of rr.getClientRects()) for (const i of imgs) { if (i.contains(el) || el.contains(i)) continue; const b = i.getBoundingClientRect(); const w = Math.min(t.right, b.right) - Math.max(t.left, b.left), h = Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top); if (w > 4 && h > 4) hits.push(`"${txt(el)}" × ${(i.getAttribute("src") || "").slice(-28)} ${Math.round(w)}x${Math.round(h)}`); }
  }
  out.textOverImage = [...new Set(hits)].slice(0, 6);
  // Sticky/fixed elements: share of viewport height covered at scroll 0.
  out.fixedCover = [...document.querySelectorAll("body *")].filter((e) => vis(e) && ["fixed", "sticky"].includes(getComputedStyle(e).position)).map((e) => { const r = e.getBoundingClientRect(); return { n: `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 28)}`, h: Math.round(r.height), top: Math.round(r.top), pos: getComputedStyle(e).position }; }).filter((x) => x.h > 0 && x.h < vh).slice(0, 5);
  out.fixedHeightPct = Math.round(out.fixedCover.filter((x) => x.pos === "fixed" || x.top <= 1).reduce((s, x) => s + x.h, 0) / vh * 100);
  // Type scale and button sizes for consistency comparisons.
  const fs = (sel) => [...new Set([...document.querySelectorAll(sel)].filter(vis).map((e) => getComputedStyle(e).fontSize))].slice(0, 6);
  out.type = { h1: fs("h1"), h2: fs("main h2"), h3: fs("main h3"), body: fs("main p") };
  out.buttons = [...new Set([...document.querySelectorAll("main a[class*=button],main button,main a.showroom-button")].filter(vis).map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return `${Math.round(r.height)}h/${s.borderRadius.split(" ")[0]}`; }))].slice(0, 8);
  out.h1Count = document.querySelectorAll("h1").length;
  return out;
};

/** First three Tab stops: does the focused element show a visible ring? */
const FOCUS = async (page) => {
  const res = [];
  await page.evaluate(() => document.activeElement?.blur());
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    res.push(await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e); const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 1) || (s.boxShadow && s.boxShadow !== "none"); const r = e.getBoundingClientRect(); return { el: `${e.tagName.toLowerCase()} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24)}"`, ring: !!ring, onscreen: r.bottom > 0 && r.top < innerHeight }; }));
  }
  return res.filter(Boolean);
};

const out = { base: BASE, capturedAt: new Date().toISOString(), cases: [], notes: {} };
const browser = await chromium.launch();

async function open(loc, w, seed = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: 1 });
  if (seed) await ctx.addInitScript((l) => { try { localStorage.setItem("jojo-usafi.locale.v1", l); } catch {} }, loc);
  const page = await ctx.newPage(); const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
  page.on("console", (m) => { if (m.type() === "error" && /#418|hydrat/i.test(m.text())) errors.push("hydration: " + m.text().slice(0, 100)); });
  return { ctx, page, errors };
}
async function reveal(page) { const h = await page.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 600) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(70); } await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(350); }
async function record(page, errors, name, loc, w, extra = {}) {
  await reveal(page);
  const a = await page.evaluate(AUDIT);
  const focus = w >= 360 && [360, 1280].includes(w) ? await FOCUS(page) : undefined;
  await page.evaluate(() => scrollTo(0, 0));
  const file = `${name}-${loc}-${w}.jpg`;
  writeFileSync(join(TMP, file), await sharp(await page.screenshot({ fullPage: false })).jpeg({ quality: 68, mozjpeg: true }).toBuffer());
  writeFileSync(join(TMP, `full-${file}`), await sharp(await page.screenshot({ fullPage: true })).resize({ width: Math.min(w, 800) }).jpeg({ quality: 55, mozjpeg: true }).toBuffer());
  out.cases.push({ page: name, loc, w, errors: [...errors], ...a, focus, ...extra });
}

try {
  // Discover slugs once (EN 1440).
  const d = await open("en", 1440); await d.page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  const cats = await d.page.$$eval("[data-qa-anchor=shop-filters] [role=radio]", (els) => els.map((e) => e.textContent.replace(/\d+$/, "").trim()));
  const catSlugs = []; const n = cats.length;
  for (let i = 1; i < n; i++) { await d.page.goto(BASE + "/shop", { waitUntil: "networkidle" }); await d.page.locator("[data-qa-anchor=shop-filters] [role=radio]").nth(i).click(); await d.page.waitForURL(/[?&](category|need)=/, { timeout: 15000 }).catch(() => {}); catSlugs.push(new URL(d.page.url()).search); }
  await d.page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  const prods = await d.page.$$eval("main article", (as) => as.map((a) => ({ href: a.querySelector("h3 a")?.getAttribute("href"), offer: !!a.querySelector("s, del, [class*=line-through]") })));
  let offer = prods.find((p) => p.offer)?.href ?? null; const plain = prods.find((p) => !p.offer)?.href;
  if (!offer) { // product page can show an offer even if the card does not; probe up to 25 products
    for (const p of prods.slice(0, 25)) { await d.page.goto(BASE + p.href, { waitUntil: "domcontentloaded" }); if (await d.page.locator("main s, main del, main [class*=line-through]").count()) { offer = p.href; break; } }
  }
  out.notes = { categories: catSlugs, plainProduct: plain, offerProduct: offer ?? "NONE FOUND in first 25 products", productCount: prods.length };
  await d.ctx.close();
  const slugOf = (h) => h?.split("/product/")[1];

  const pages = [
    ["home", () => "/"], ["shop", () => "/shop"], ["shop-sort", () => "/shop?sort=price-asc"], ["shop-search", () => "/shop?q=ozone"], ["shop-nomatch", () => "/shop?q=zzzzzz"],
    ...catSlugs.map((q, i) => [`shop-cat${i + 1}`, () => `/shop${q}`]),
    ["product", () => `/product/${slugOf(plain)}`], ...(offer ? [["product-offer", () => `/product/${slugOf(offer)}`]] : []),
    ["cart-empty", () => "/cart"], ["cart-filled", () => "/cart", true], ["checkout", () => "/checkout", true], ["track-order", () => "/track-order"], ["contact", () => "/contact"], ["notfound", () => "/does-not-exist-ux05"],
  ].filter(([n]) => !ONLY || ONLY.includes(n));

  for (const loc of LOCALES) for (const w of WIDTHS) {
    for (const [name, path, filled] of pages) {
      const { ctx, page, errors } = await open(loc, w);
      try {
        if (filled) { await page.goto(`${BASE}${pre(loc)}/product/${slugOf(plain)}`, { waitUntil: "networkidle" }); const add = page.getByRole("button", { name: /add to cart|weka kikapuni/i }).first(); await add.click({ timeout: 20000 }).catch(() => {}); await page.waitForTimeout(500); if (await page.locator("dialog.slide-over[open]").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(500); } }
        await page.goto(`${BASE}${pre(loc)}${path()}`, { waitUntil: "networkidle", timeout: 90000 });
        await record(page, errors, name, loc, w);
      } catch (e) { out.cases.push({ page: name, loc, w, fatal: String(e).slice(0, 160) }); }
      await ctx.close();
    }
    // Cart drawer (open from header, filled) and mobile menu / language switcher.
    { const { ctx, page, errors } = await open(loc, w);
      try {
        await page.goto(`${BASE}${pre(loc)}/product/${slugOf(plain)}`, { waitUntil: "networkidle" });
        await page.getByRole("button", { name: /add to cart|weka kikapuni/i }).first().click({ timeout: 20000 }).catch(() => {}); await page.waitForTimeout(900);
        if (!(await page.locator("dialog.slide-over[open]").count())) await page.locator('[data-qa-anchor="cart"]').first().click();
        await page.waitForTimeout(800);
        const a = await page.evaluate(AUDIT);
        writeFileSync(join(TMP, `drawer-${loc}-${w}.jpg`), await sharp(await page.screenshot()).jpeg({ quality: 68 }).toBuffer());
        out.cases.push({ page: "cart-drawer", loc, w, errors, ...a });
      } catch (e) { out.cases.push({ page: "cart-drawer", loc, w, fatal: String(e).slice(0, 160) }); }
      await ctx.close(); }
    console.log(`done ${loc}-${w}`);
  }
  // Language gate (no seeded locale) and admin sign-in, at phone and desktop.
  for (const w of [390, 1440]) {
    { const { ctx, page, errors } = await open("en", w, false);
      try { await page.goto(BASE + "/", { waitUntil: "networkidle" }); await page.waitForTimeout(1200); const gate = await page.locator("dialog[open], [role=dialog]").count();
        writeFileSync(join(TMP, `gate-en-${w}.jpg`), await sharp(await page.screenshot()).jpeg({ quality: 68 }).toBuffer());
        out.cases.push({ page: "language-gate", loc: "none", w, errors, gateDialogs: gate, ...(await page.evaluate(AUDIT)) }); } catch (e) { out.cases.push({ page: "language-gate", w, fatal: String(e).slice(0, 160) }); }
      await ctx.close(); }
    { const { ctx, page, errors } = await open("en", w);
      try { await page.goto(BASE + "/admin/sign-in", { waitUntil: "networkidle" }); await record(page, errors, "admin-signin", "en", w); } catch (e) { out.cases.push({ page: "admin-signin", w, fatal: String(e).slice(0, 160) }); }
      await ctx.close(); }
  }
} finally {
  await browser.close();
  writeFileSync(join(HERE, "raw.json"), JSON.stringify(out, null, 1));
  console.log("cases", out.cases.length, JSON.stringify(out.notes));
}
