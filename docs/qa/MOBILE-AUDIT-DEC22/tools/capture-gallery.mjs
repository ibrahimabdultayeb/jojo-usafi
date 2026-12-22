/**
 * Mobile audit, Dec 22 — device gallery capture.
 *
 * Photographs the customer website on phones and tablets (touch emulation on)
 * and writes compressed JPGs plus a manifest into ../gallery.
 *
 *   BASE_URL=http://localhost:3401 node docs/qa/MOBILE-AUDIT-DEC22/tools/capture-gallery.mjs
 *
 * Local build only. Never point BASE_URL at the live site (it records visits).
 * Optional: ONLY=390x844 (comma list of device ids) to re-shoot some devices.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3401";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE_URL)) {
  throw new Error("Refusing to capture anything but a local server: " + BASE_URL);
}

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const out = path.resolve(here, "../gallery");
fs.mkdirSync(path.join(out, "shots"), { recursive: true });
fs.mkdirSync(path.join(out, "full"), { recursive: true });

const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/lib/catalogue/generated/catalogue.json"), "utf8"));
const publishable = catalogue.products.filter(p => p.publishable);
const families = new Map();
for (const p of publishable) families.set(p.familyId, (families.get(p.familyId) ?? 0) + 1);
const product = publishable.find(p => (families.get(p.familyId) ?? 0) > 1) ?? publishable[0];
const seedCart = JSON.stringify(publishable.slice(0, 3).map((p, i) => ({ sku: p.sku, quantity: i + 1 })));

const PHONE_UA = devices["iPhone 14 Pro"].userAgent;
const TABLET_UA = devices["iPad Pro 11"].userAgent;

export const DEVICES = [
  { id: "320x568", label: "Small phone", note: "iPhone SE (1st gen) class", width: 320, height: 568, kind: "phone" },
  { id: "360x800", label: "Android phone", note: "Galaxy A / S class", width: 360, height: 800, kind: "phone" },
  { id: "390x844", label: "iPhone", note: "iPhone 13 / 14 / 15", width: 390, height: 844, kind: "phone", sw: true },
  { id: "430x932", label: "Large iPhone", note: "iPhone Pro Max / Plus", width: 430, height: 932, kind: "phone" },
  { id: "844x390", label: "Phone, landscape", note: "iPhone 14 turned sideways", width: 844, height: 390, kind: "landscape" },
  { id: "768x1024", label: "iPad mini", note: "small tablet, portrait", width: 768, height: 1024, kind: "tablet", sw: true },
  { id: "820x1180", label: "iPad Air", note: "tablet, portrait", width: 820, height: 1180, kind: "tablet" },
  { id: "1024x1366", label: "iPad Pro 12.9\"", note: "large tablet, portrait", width: 1024, height: 1366, kind: "tablet" },
];

export const SCREENS = [
  { id: "home", label: "Home", path: "/", full: true },
  { id: "shop", label: "Shop", path: "/shop", full: true },
  { id: "category", label: "Category (Laundry Care)", path: "/shop?category=laundry-care", full: true },
  { id: "product", label: "Product", path: `/product/${product.slug}`, full: true },
  { id: "search", label: "Search open", path: "/", action: "search" },
  { id: "menu", label: "Menu open", path: "/", action: "menu" },
  { id: "drawer", label: "Cart drawer", path: `/product/${product.slug}`, action: "drawer", cart: true },
  { id: "cart", label: "Cart", path: "/cart", full: true, cart: true },
  { id: "checkout", label: "Checkout", path: "/checkout", full: true, cart: true },
  { id: "track", label: "Track order", path: "/track-order", full: true },
  { id: "contact", label: "Contact", path: "/contact", full: true },
  { id: "notfound", label: "404 page", path: "/this-page-does-not-exist", full: true },
];

const only = process.env.ONLY ? new Set(process.env.ONLY.split(",")) : null;
const jobs = [];
for (const device of DEVICES) {
  if (only && !only.has(device.id)) continue;
  jobs.push({ device, lang: "en" });
  if (device.sw) jobs.push({ device, lang: "sw" });
}

const manifestFile = path.join(out, "manifest.json");
const manifest = fs.existsSync(manifestFile) && only
  ? JSON.parse(fs.readFileSync(manifestFile, "utf8"))
  : { captured: null, base: "local production build", product: product.slug, devices: DEVICES, screens: SCREENS, shots: {} };

const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args);
const wait = ms => new Promise(r => setTimeout(r, ms));

function url(lang, p) {
  const prefix = lang === "sw" ? "/sw" : "";
  if (p === "/") return BASE_URL + (prefix || "/");
  return BASE_URL + prefix + p;
}

async function newContext(browser, device, lang, cart, dsf) {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    screen: { width: device.width, height: device.height },
    deviceScaleFactor: dsf,
    isMobile: true,
    hasTouch: true,
    userAgent: device.kind === "tablet" ? TABLET_UA : PHONE_UA,
    locale: lang === "sw" ? "sw-TZ" : "en-GB",
  });
  await context.addInitScript(([localeCode, cartValue]) => {
    try {
      localStorage.setItem("jojo-usafi.locale.v1", localeCode);
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
      if (cartValue) localStorage.setItem("jojo-usafi.cart.v1", cartValue);
      else localStorage.removeItem("jojo-usafi.cart.v1");
    } catch { /* storage blocked */ }
  }, [lang, cart ? seedCart : null]);
  return context;
}

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForFunction(() => [...document.images].filter(i => {
    const r = i.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.width > 0;
  }).every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  await wait(1400);
}

/** Walk the page slowly so scroll-revealed sections and lazy photos are really there. */
async function walk(page) {
  const pending = await page.evaluate(async () => {
    for (const img of document.images) img.loading = "eager";
    const step = Math.max(160, Math.round(innerHeight * 0.45));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise(r => setTimeout(r, 160));
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    await new Promise(r => setTimeout(r, 700));
    return document.querySelectorAll('[data-reveal="pending"]').length;
  });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await wait(1200);
  return pending;
}

/** What the first screen is made of: fixed/sticky bars, and where the first product photo starts. */
async function firstScreenMetrics(page) {
  return page.evaluate(() => {
    const vw = innerWidth, vh = innerHeight;
    const bars = [];
    for (const el of document.querySelectorAll("body *")) {
      const cs = getComputedStyle(el);
      if (cs.position !== "fixed" && cs.position !== "sticky") continue;
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 16 || r.bottom <= 0 || r.top >= vh) continue;
      if (bars.some(b => b.el.contains(el))) continue;
      bars.push({ el, name: el.getAttribute("data-qa") || el.getAttribute("data-qa-anchor") || el.tagName.toLowerCase() + "." + String(el.className).split(" ").slice(0, 2).join("."), top: Math.round(r.top), height: Math.round(Math.min(r.bottom, vh) - Math.max(r.top, 0)), width: Math.round(r.width) });
    }
    const photos = [...document.querySelectorAll("main img, img")].filter(i => {
      const r = i.getBoundingClientRect();
      return r.width >= 64 && r.height >= 64 && i.closest('a[href*="/product/"], [data-qa*="product"], article');
    }).map(i => i.getBoundingClientRect());
    const firstProduct = photos.length ? Math.round(Math.min(...photos.map(r => r.top))) : null;
    const visibleProducts = photos.filter(r => r.top >= 0 && r.bottom <= vh).length;
    return {
      viewport: [vw, vh],
      bars: bars.map(({ el, ...rest }) => rest),
      firstProductPhotoTop: firstProduct,
      productPhotosFullyVisible: visibleProducts,
      pageHeight: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
}

/** Census of type, weights and colours actually used on the whole page. */
async function census(page) {
  return page.evaluate(() => {
    const type = new Map(), colors = new Map(), fonts = new Map();
    for (const el of document.querySelectorAll("body *")) {
      const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
      if (!own) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;
      const family = cs.fontFamily.split(",")[0].replace(/["']/g, "").trim();
      const key = `${family} ${cs.fontSize}/${cs.fontWeight}`;
      type.set(key, (type.get(key) ?? 0) + 1);
      fonts.set(family, (fonts.get(family) ?? 0) + 1);
      colors.set(cs.color, (colors.get(cs.color) ?? 0) + 1);
    }
    const sort = m => [...m].sort((a, b) => b[1] - a[1]);
    return { type: sort(type), fonts: sort(fonts), textColours: sort(colors) };
  });
}

async function act(page, action) {
  if (action === "search") {
    const toggle = page.locator('[data-qa-anchor="search-toggle"]');
    if (await toggle.isVisible().catch(() => false)) await toggle.tap();
    else await page.locator(".search-pill input").first().tap();
    await wait(1100);
  } else if (action === "menu") {
    await page.locator('[data-qa-anchor="menu"]').first().tap();
    await wait(1600);
  } else if (action === "drawer") {
    await page.locator('[data-qa-anchor="cart"]').first().tap();
    await wait(1300);
  }
}

async function toJpg(buffer, file, { maxWidth, quality }) {
  let img = sharp(buffer, { limitInputPixels: false });
  const meta = await img.metadata();
  if (maxWidth && meta.width > maxWidth) img = img.resize({ width: maxWidth });
  await img.jpeg({ quality, mozjpeg: true }).toFile(file);
  const done = await sharp(file).metadata();
  return { w: done.width, h: done.height, kb: Math.round(fs.statSync(file).size / 1024) };
}

async function shoot(browser, { device, lang }) {
  const tag = `${device.id}/${lang}`;
  // Pass 1: first screen as a shopper sees it on arrival (2x pixels for crisp crops).
  for (const screen of SCREENS) {
    const key = `${device.id}_${lang}_${screen.id}`;
    const context = await newContext(browser, device, lang, screen.cart, 2);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
    try {
      const response = await page.goto(url(lang, screen.path), { waitUntil: "load", timeout: 60000 });
      await settle(page);
      if (screen.action) await act(page, screen.action);
      const metrics = await firstScreenMetrics(page);
      const png = await page.screenshot({ type: "png" });
      const maxWidth = device.kind === "tablet" ? 1100 : device.kind === "landscape" ? 1300 : undefined;
      const first = await toJpg(png, path.join(out, "shots", key + ".jpg"), { maxWidth, quality: 76 });
      manifest.shots[key] = { ...(manifest.shots[key] ?? {}), status: response?.status() ?? null, first, metrics, errors };
      log(tag, screen.id, "first screen", first.kb + "KB");
    } catch (error) {
      manifest.shots[key] = { ...(manifest.shots[key] ?? {}), failed: String(error).slice(0, 300) };
      log(tag, screen.id, "FAILED first screen", String(error).slice(0, 200));
    } finally {
      await context.close();
    }
  }
  // Pass 2: full pages at 1x after walking the page, so nothing is falsely blank.
  for (const screen of SCREENS.filter(s => s.full)) {
    const key = `${device.id}_${lang}_${screen.id}`;
    const context = await newContext(browser, device, lang, screen.cart, 1);
    const page = await context.newPage();
    try {
      await page.goto(url(lang, screen.path), { waitUntil: "load", timeout: 60000 });
      await settle(page);
      const pendingReveals = await walk(page);
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const png = await page.screenshot({ type: "png", fullPage: true });
      const full = await toJpg(png, path.join(out, "full", key + ".jpg"), { quality: 66 });
      const types = device.id === "390x844" && lang === "en" ? await census(page) : undefined;
      manifest.shots[key] = { ...(manifest.shots[key] ?? {}), full, pageHeight: height, screens: +(height / device.height).toFixed(1), pendingReveals, census: types };
      log(tag, screen.id, "full page", height + "px", full.kb + "KB", pendingReveals ? `(${pendingReveals} still hidden!)` : "");
    } catch (error) {
      manifest.shots[key] = { ...(manifest.shots[key] ?? {}), fullFailed: String(error).slice(0, 300) };
      log(tag, screen.id, "FAILED full page", String(error).slice(0, 200));
    } finally {
      await context.close();
    }
  }
}

const browser = await chromium.launch();
const queue = [...jobs];
const workers = Array.from({ length: Number(process.env.WORKERS ?? 3) }, async () => {
  while (queue.length) await shoot(browser, queue.shift());
});
await Promise.all(workers);
await browser.close();

manifest.captured = new Date().toISOString();
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));

// Inline the manifest into the gallery page so index.html works from disk with no server.
const indexFile = path.join(out, "index.html");
if (fs.existsSync(indexFile)) {
  const html = fs.readFileSync(indexFile, "utf8");
  const slim = { captured: manifest.captured, product: manifest.product, devices: DEVICES, screens: SCREENS.map(({ id, label, full }) => ({ id, label, full: !!full })), shots: Object.fromEntries(Object.entries(manifest.shots).map(([k, v]) => [k, { first: v.first ? [v.first.w, v.first.h] : null, full: v.full ? [v.full.w, v.full.h] : null, screens: v.screens ?? null, status: v.status ?? null, failed: !!(v.failed || v.fullFailed) }])) };
  const next = html.replace(/<script id="manifest" type="application\/json">[\s\S]*?<\/script>/, `<script id="manifest" type="application/json">${JSON.stringify(slim)}</script>`);
  fs.writeFileSync(indexFile, next);
}
log("done", Object.keys(manifest.shots).length, "screens");
