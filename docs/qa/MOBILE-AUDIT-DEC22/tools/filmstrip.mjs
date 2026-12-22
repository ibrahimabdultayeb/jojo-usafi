/**
 * Motion evidence as filmstrips (a row of frames with timestamps), 390x844.
 *   BASE_URL=http://localhost:3401 node docs/qa/MOBILE-AUDIT-DEC22/tools/filmstrip.mjs
 * Writes ../evidence/motion-*.jpg. Timestamps are measured, not planned:
 * each screenshot takes time, so gaps are uneven.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3401";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE_URL)) throw new Error("Local server only");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const outDir = path.resolve(here, "../evidence");
fs.mkdirSync(outDir, { recursive: true });
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/lib/catalogue/generated/catalogue.json"), "utf8"));
const publishable = catalogue.products.filter(p => p.publishable);
const fam = new Map(); for (const p of publishable) fam.set(p.familyId, (fam.get(p.familyId) ?? 0) + 1);
const product = publishable.find(p => (fam.get(p.familyId) ?? 0) > 1);
const seedCart = JSON.stringify(publishable.slice(0, 3).map((p, i) => ({ sku: p.sku, quantity: i + 1 })));
const W = 390, H = 844, FRAME_W = 210;

async function open(browser, url, cart) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
  await context.addInitScript(([c]) => {
    localStorage.setItem("jojo-usafi.locale.v1", "en");
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    if (c) localStorage.setItem("jojo-usafi.cart.v1", c); else localStorage.removeItem("jojo-usafi.cart.v1");
  }, [cart ? seedCart : null]);
  const page = await context.newPage();
  await page.goto(BASE_URL + url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  return { context, page };
}

async function strip(frames, file, title) {
  const scale = FRAME_W / W, fh = Math.round(H * scale), gap = 10, label = 26, head = 34;
  const width = frames.length * FRAME_W + (frames.length + 1) * gap;
  const height = head + fh + label + gap;
  const layers = [];
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  layers.push({ input: Buffer.from(`<svg width="${width}" height="${head}"><text x="${gap}" y="23" font-family="Segoe UI, Arial" font-size="16" font-weight="600" fill="#0f1b33">${esc(title)}</text></svg>`), left: 0, top: 0 });
  for (const [i, f] of frames.entries()) {
    const img = await sharp(f.png).resize({ width: FRAME_W }).toBuffer();
    const left = gap + i * (FRAME_W + gap);
    layers.push({ input: img, left, top: head });
    layers.push({ input: Buffer.from(`<svg width="${FRAME_W}" height="${label}"><text x="${FRAME_W / 2}" y="18" text-anchor="middle" font-family="Segoe UI, Arial" font-size="13" fill="#5b6577">${esc(f.label)}</text></svg>`), left, top: head + fh + 2 });
  }
  await sharp({ create: { width, height, channels: 3, background: "#eef1f5" } }).composite(layers).jpeg({ quality: 78, mozjpeg: true }).toFile(path.join(outDir, file));
  console.log("wrote", file);
}

async function timed(page, trigger, delays) {
  const frames = [];
  const t0 = Date.now();
  await trigger();
  for (const d of delays) {
    const wait = d - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    const at = Date.now() - t0;
    frames.push({ png: await page.screenshot(), label: `${at} ms` });
  }
  return frames;
}

const browser = await chromium.launch();
const delays = [0, 120, 240, 400, 650, 1100];

{ const { context, page } = await open(browser, "/", false);
  const before = { png: await page.screenshot(), label: "before tap" };
  const frames = await timed(page, () => page.locator('[data-qa-anchor="menu"]').tap(), delays);
  await strip([before, ...frames], "motion-menu-390.jpg", "Menu opening, 390×844 (time after tapping the menu button)");
  await context.close(); }

{ const { context, page } = await open(browser, `/product/${product.slug}`, true);
  const before = { png: await page.screenshot(), label: "before tap" };
  const frames = await timed(page, () => page.locator('[data-qa-anchor="cart"]').first().tap(), delays);
  await strip([before, ...frames], "motion-drawer-390.jpg", "Cart drawer opening, 390×844 (time after tapping the bag)");
  await context.close(); }

{ const { context, page } = await open(browser, "/", false);
  const before = { png: await page.screenshot(), label: "before tap" };
  const frames = await timed(page, () => page.locator('[data-qa-anchor="search-toggle"]').tap(), delays);
  await strip([before, ...frames], "motion-search-390.jpg", "Search opening, 390×844 (time after tapping search)");
  await context.close(); }

{ const { context, page } = await open(browser, "/", false);
  const { top, height } = await page.evaluate(() => { const s = document.querySelector(".showroom-needs"); const r = s.getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; });
  const frames = [];
  const header = 60;
  for (let i = 0; i <= 6; i++) {
    const y = Math.round(top - header + (height - H + header) * (i / 6));
    await page.evaluate(v => scrollTo({ top: v, behavior: "instant" }), y);
    await page.waitForTimeout(700);
    frames.push({ png: await page.screenshot(), label: `scrolled ${Math.round((y - (top - header)) / H * 10) / 10} screens` });
  }
  await strip(frames, "motion-shop-by-need-390.jpg", `Shop by Need while scrolling, 390×844: the pinned section is ${Math.round(height)}px = ${(height / H).toFixed(1)} screens of scrolling for 5 slides`);
  await context.close(); }

await browser.close();
