// UX-01 baseline capture. Read-only: GET requests, a client-side (localStorage)
// add-to-cart, and keyboard Escape. No sign-in, no form submission, no DB writes.
// Usage (from repo root, with `npx next dev -p 3005` running):
//   node docs/qa/UX-01/capture.mjs
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.UX01_BASE ?? "http://localhost:3005";
const OUT = join(dirname(fileURLToPath(import.meta.url)), "baseline");
mkdirSync(OUT, { recursive: true });

const ONLY = (process.env.UX01_WIDTHS ?? "").split(",").filter(Boolean).map(Number);
const VIEWPORTS = [
  [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [3440, 1440],
].filter(([w]) => !ONLY.length || ONLY.includes(w));
const RESULT_FILE = ONLY.length ? `measurements-${ONLY.join("-")}.json` : "measurements.json";
const results = { base: BASE, capturedAt: new Date().toISOString(), widths: {} };

/** JPEG q72. A full-page capture over 500 KB is re-taken capped to 2 screens (UX-01c budget). */
const capped = [];
async function shot(page, name, opts = {}) {
  const path = join(OUT, name);
  const buf = await page.screenshot({ ...opts, path, type: "jpeg", quality: 72 });
  if (opts.fullPage && buf.length > 500 * 1024) {
    const vp = page.viewportSize();
    await page.screenshot({ path, type: "jpeg", quality: 72, fullPage: true, clip: { x: 0, y: 0, width: vp.width, height: vp.height * 2 } });
    capped.push(name);
  }
}

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 90_000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(1200);
}

/** Scroll-reveal sections stay transparent until seen; walk the page first. */
async function revealAll(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => Math.round(innerHeight * 0.6));
  for (let y = 0; y < h; y += step) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(140); }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
}

const rect = (page, sel) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
}, sel);

const overflow = (page) => page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
}));

/** Heuristic: text elements whose box intersects a non-backdrop image box. */
const textOverImages = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const imgs = [...document.querySelectorAll("img")].filter((img) => {
    const r = img.getBoundingClientRect();
    return r.width > 8 && r.height > 8 && r.width < vw * 0.5 && !img.classList.contains("showroom-backdrop")
      && getComputedStyle(img).visibility !== "hidden" && !img.closest('[aria-hidden="true"]');
  });
  const texts = [...document.querySelectorAll("h1,h2,h3,h4,p,a,button,span,strong,small,dd,dt,label")].filter((el) =>
    [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1));
  const hits = [];
  for (const img of imgs) {
    const a = img.getBoundingClientRect();
    for (const t of texts) {
      if (t.contains(img) || img.closest("a,button") === t) continue;
      const b = t.getBoundingClientRect();
      if (b.width === 0 || b.height === 0) continue;
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix > 4 && iy > 4) hits.push({
        text: t.textContent.trim().slice(0, 60), textBox: [b.x, b.y + scrollY, b.width, b.height].map(Math.round),
        img: (img.getAttribute("src") || "").slice(0, 80), imgBox: [a.x, a.y + scrollY, a.width, a.height].map(Math.round),
      });
    }
  }
  return { count: hits.length, samples: hits.slice(0, 8) };
});

async function logoTrackX(page) {
  return page.evaluate(() => {
    const strip = document.querySelector(".showroom-logo-strip");
    const track = strip?.querySelector("ul, [class*=track]");
    if (!track) return null;
    return Math.round(track.getBoundingClientRect().x * 10) / 10;
  });
}

async function home(page, w) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await settle(page);
  await shot(page, `home-hero-${w}.jpg`);
  await revealAll(page);
  await shot(page, `home-${w}.jpg`, { fullPage: true });
  const m = {
    overflow: await overflow(page),
    headerRow: await rect(page, ".showroom-header-row"),
    headerNav: await rect(page, ".showroom-header-nav"),
    hero: await rect(page, ".showroom-hero"),
    heroCanvas: await rect(page, ".showroom-canvas"),
    heroBackdrop: await rect(page, ".showroom-backdrop"),
    heroCopy: await rect(page, ".showroom-hero-copy"),
    heroH1: await rect(page, "#showroom-hero-title"),
    heroActions: await rect(page, ".showroom-actions"),
    stands: await page.$$eval(".showroom-stand-product", (els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { cls: el.className, x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
    })),
    textOverImages: await textOverImages(page),
  };
  m.heroCopyOverlapsStand = m.stands.some((s) => m.heroCopy && s.x < m.heroCopy.x + m.heroCopy.w && s.x + s.w > m.heroCopy.x && s.y < m.heroCopy.y + m.heroCopy.h && s.y + s.h > m.heroCopy.y);
  // Logo strip: scrollbar + time-based motion + hover pause.
  const strip = page.locator(".showroom-logo-strip");
  if (await strip.count()) {
    await strip.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    await shot(page, `logo-strip-${w}.jpg`, { clip: await strip.boundingBox().then((b) => ({ x: 0, y: b.y, width: w, height: Math.max(40, b.height) })) }).catch(() => {});
    m.logoStrip = await page.evaluate(() => {
      const s = document.querySelector(".showroom-logo-strip");
      const scrollables = [s, ...s.querySelectorAll("*")].filter((el) => el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX));
      const bars = [s, ...s.querySelectorAll("*")].filter((el) => el.offsetHeight - el.clientHeight > 2 && el.clientHeight > 0);
      const r = s.getBoundingClientRect();
      return { box: [r.x, r.y + scrollY, r.width, r.height].map(Math.round), userScrollableDescendants: scrollables.length, elementsWithHorizontalScrollbarGutter: bars.length, standaloneEcoPlusLogo: [...s.querySelectorAll("img")].some((i) => /ecoplus/i.test(i.alt + i.src) && !/surfex|kleen|brand/i.test(i.alt)), logoAlts: [...new Set([...s.querySelectorAll("img")].map((i) => i.alt))] };
    });
    await page.mouse.move(2, 2);
    const t0 = await logoTrackX(page); await page.waitForTimeout(1000); const t1 = await logoTrackX(page);
    const box = await strip.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(700);
    const h0 = await logoTrackX(page); await page.waitForTimeout(1000); const h1 = await logoTrackX(page);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(700);
    const r0 = await logoTrackX(page); await page.waitForTimeout(1000); const r1 = await logoTrackX(page);
    m.logoMotion = { idleDeltaPx1s: t0 == null ? null : Math.round((t1 - t0) * 10) / 10, hoverDeltaPx1s: h0 == null ? null : Math.round((h1 - h0) * 10) / 10, resumedDeltaPx1s: r0 == null ? null : Math.round((r1 - r0) * 10) / 10 };
  }
  return m;
}

async function shop(page, w) {
  await page.goto(`${BASE}/shop`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await settle(page);
  await revealAll(page);
  await shot(page, `shop-${w}.jpg`, { fullPage: true });
  const href = await page.$$eval('a[href^="/product/"]', (as) => as.map((a) => a.getAttribute("href"))[0] ?? null);
  return { overflow: await overflow(page), headerRow: await rect(page, ".showroom-header-row"), firstProductHref: href, textOverImages: await textOverImages(page) };
}

async function product(page, w, href) {
  await page.goto(`${BASE}${href}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await settle(page);
  await revealAll(page);
  await shot(page, `product-${w}.jpg`, { fullPage: true });
  return { href, devErrorOverlay: await page.evaluate(() => !!document.querySelector("nextjs-portal")?.shadowRoot?.querySelector("[data-nextjs-dialog], [data-nextjs-dialog-overlay]")), overflow: await overflow(page), headerRow: await rect(page, ".showroom-header-row"), textOverImages: await textOverImages(page) };
}

async function cartDrawer(page, w) {
  // Still on the product page. Add to the client-side cart only.
  const add = page.getByRole("button", { name: /add to cart|add to bag|ongeza/i }).first();
  const m = { addButtonFound: (await add.count()) > 0 };
  if (m.addButtonFound) { await add.click(); await page.waitForTimeout(700); }
  // Close anything the add opened, so the measured opener is the header cart button.
  if (await page.locator("dialog.slide-over[open]").count()) { await page.keyboard.press("Escape"); await page.waitForTimeout(700); }
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => ({ scrollY: Math.round(scrollY), clientWidth: document.documentElement.clientWidth, headerX: Math.round(document.querySelector(".showroom-header-row")?.getBoundingClientRect().x ?? -1), bodyOverflow: document.body.style.overflow }));
  const opener = page.locator('[data-qa-anchor="cart"]').first();
  m.openerVisible = await opener.isVisible();
  if (!m.openerVisible) return m;
  await opener.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  await shot(page, `cart-drawer-${w}.jpg`);
  m.open = await page.evaluate(() => {
    const d = document.querySelector("dialog.slide-over");
    const p = d?.querySelector(".slide-over-panel")?.getBoundingClientRect();
    const a = document.activeElement;
    return { dialogOpen: !!d?.open, entered: d?.hasAttribute("data-entered") ?? false, panel: p ? [p.x, p.y, p.width, p.height].map(Math.round) : null,
      focused: a ? `${a.tagName.toLowerCase()}[aria-label=${a.getAttribute("aria-label")}]` : null, focusInsideDialog: !!d?.contains(a),
      bodyOverflow: document.body.style.overflow, clientWidth: document.documentElement.clientWidth,
      headerX: Math.round(document.querySelector(".showroom-header-row")?.getBoundingClientRect().x ?? -1) };
  });
  // Mid-exit sample proves an exit transition exists (not just a disappearance).
  await page.keyboard.press("Escape");
  await page.waitForTimeout(120);
  m.midExit = await page.evaluate(() => { const p = document.querySelector("dialog.slide-over .slide-over-panel"); return p ? { present: true, transform: getComputedStyle(p).transform } : { present: false }; });
  await page.waitForTimeout(800);
  m.closed = await page.evaluate(() => {
    const a = document.activeElement;
    return { dialogPresent: !!document.querySelector("dialog.slide-over"), focusedIsCartButton: a?.getAttribute("data-qa-anchor") === "cart",
      scrollY: Math.round(scrollY), bodyOverflow: document.body.style.overflow, clientWidth: document.documentElement.clientWidth,
      headerX: Math.round(document.querySelector(".showroom-header-row")?.getBoundingClientRect().x ?? -1) };
  });
  m.before = before;
  m.headerShiftWhileOpenPx = m.open.headerX - before.headerX;
  m.scrollRestored = m.closed.scrollY === before.scrollY;
  return m;
}

async function signIn(page, w) {
  await page.goto(`${BASE}/admin/sign-in`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await settle(page);
  await shot(page, `admin-sign-in-${w}.jpg`);
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    const form = document.querySelector("form");
    const panel = form?.closest("section,main,div[class*=auth]") ?? form;
    const r = panel?.getBoundingClientRect();
    return { overflow: document.documentElement.scrollWidth > vw, viewport: [vw, vh], scrollHeight: document.documentElement.scrollHeight,
      panelClass: panel?.className?.toString().slice(0, 80) ?? null, panel: r ? [r.x, r.y, r.width, r.height].map(Math.round) : null,
      panelCentreOffsetX: r ? Math.round(r.x + r.width / 2 - vw / 2) : null,
      globeMotif: !!document.querySelector('[class*=globe], [data-icon=globe]') };
  });
}

// `next dev` needs eval(); the app CSP (next.config.ts:62) omits 'unsafe-eval', so
// without this flag the dev pages never hydrate (EvalError on every page). Set
// UX01_BYPASS_CSP=0 to reproduce that. Production builds do not need eval.
const BYPASS = process.env.UX01_BYPASS_CSP !== "0";
results.bypassCSP = BYPASS;
const browser = await chromium.launch();
const _newContext = browser.newContext.bind(browser);
browser.newContext = (o = {}) => _newContext({ bypassCSP: BYPASS, ...o });
browser.newPage = async (o = {}) => (await browser.newContext(o)).newPage();
try {
  // Warm the dev compiler so the first width is not a compile-time capture.
  { const p = await browser.newPage(); for (const r of ["/", "/shop", "/admin/sign-in"]) await p.goto(`${BASE}${r}`, { timeout: 180_000 }).catch(() => {}); await p.close(); }
  for (const [w, h] of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    const r = {};
    try { r.home = await home(page, w); } catch (e) { r.homeError = String(e).slice(0, 300); }
    try { r.shop = await shop(page, w); } catch (e) { r.shopError = String(e).slice(0, 300); }
    try { if (r.shop?.firstProductHref) { r.product = await product(page, w, r.shop.firstProductHref); r.cartDrawer = await cartDrawer(page, w); } } catch (e) { r.productError = String(e).slice(0, 300); }
    try { r.signIn = await signIn(page, w); } catch (e) { r.signInError = String(e).slice(0, 300); }
    r.pageErrors = errors;
    results.widths[w] = r;
    console.log(`captured ${w}`);
    await ctx.close();
  }
  // Reduced motion: does the logo strip respect the OS preference?
  const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await rm.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
  const rp = await rm.newPage();
  await rp.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 120_000 }); await settle(rp);
  await rp.locator(".showroom-logo-strip").scrollIntoViewIfNeeded().catch(() => {});
  await rp.mouse.move(2, 2); await rp.waitForTimeout(600);
  const a = await logoTrackX(rp); await rp.waitForTimeout(1500); const b = await logoTrackX(rp);
  results.reducedMotion1440 = { logoDeltaPx1_5s: a == null ? null : Math.round((b - a) * 10) / 10 };
  await rm.close();
  // Authenticated admin routes: record the redirect only (no sign-in attempted).
  const ap = await browser.newPage();
  results.adminRedirects = {};
  for (const r of ["/admin/orders", "/admin/products", "/admin/inventory"]) {
    await ap.goto(`${BASE}${r}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    results.adminRedirects[r] = new URL(ap.url()).pathname;
  }
  await ap.close();
} finally {
  await browser.close();
  results.cappedImages = capped;
  writeFileSync(join(OUT, RESULT_FILE), JSON.stringify(results, null, 2));
}
