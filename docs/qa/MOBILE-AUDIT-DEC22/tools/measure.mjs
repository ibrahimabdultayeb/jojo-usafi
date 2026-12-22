/**
 * Detail measurements for the design critique (local build only):
 *  - home page section by section (top, height, heading) at several sizes
 *  - shop card anatomy: card, photo box, and how much of the photo box the
 *    product itself fills (non-white pixels, measured on a 2x capture)
 *  - badges, columns, phrase repetition
 *  - the main call-to-action button on each page: colour, shape, height
 *
 *   BASE_URL=http://localhost:3401 node docs/qa/MOBILE-AUDIT-DEC22/tools/measure.mjs
 * Writes ../evidence/details.json and prints a summary.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import sharp from "sharp";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3401";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(BASE_URL)) throw new Error("Local server only: " + BASE_URL);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../..");
const catalogue = JSON.parse(fs.readFileSync(path.join(root, "src/lib/catalogue/generated/catalogue.json"), "utf8"));
const publishable = catalogue.products.filter(p => p.publishable);
const families = new Map();
for (const p of publishable) families.set(p.familyId, (families.get(p.familyId) ?? 0) + 1);
const product = publishable.find(p => (families.get(p.familyId) ?? 0) > 1);
const seedCart = JSON.stringify(publishable.slice(0, 3).map((p, i) => ({ sku: p.sku, quantity: i + 1 })));
const wait = ms => new Promise(r => setTimeout(r, ms));
const result = {};

async function open(browser, width, height, url, cart = false) {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: width >= 700 && height > width ? devices["iPad Pro 11"].userAgent : devices["iPhone 14 Pro"].userAgent,
  });
  await context.addInitScript(([cartValue]) => {
    localStorage.setItem("jojo-usafi.locale.v1", "en");
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    if (cartValue) localStorage.setItem("jojo-usafi.cart.v1", cartValue); else localStorage.removeItem("jojo-usafi.cart.v1");
  }, [cart ? seedCart : null]);
  const page = await context.newPage();
  await page.goto(BASE_URL + url, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await wait(1200);
  return { context, page };
}

async function walk(page) {
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = "eager";
    for (let y = 0; y < document.documentElement.scrollHeight; y += 300) { scrollTo({ top: y, behavior: "instant" }); await new Promise(r => setTimeout(r, 90)); }
    scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 15000 }).catch(() => {});
  await wait(600);
}

/**
 * Fraction of a box that the product occupies: pixels clearly different from
 * the box's own background (sampled just inside the corners), ignoring a
 * 6% inset so borders, rounded corners and corner badges do not count.
 * Badges/buttons inside the box can still count; read with the crops.
 */
async function fill(page, box) {
  const buf = await page.screenshot({ clip: box });
  const { data, info } = await sharp(buf).raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { const i = (y * info.width + x) * info.channels; return [data[i], data[i + 1], data[i + 2]]; };
  const ix = Math.round(info.width * 0.06), iy = Math.round(info.height * 0.06);
  const bg = [px(ix, info.height - iy), px(info.width - ix, info.height - iy), px(Math.round(info.width / 2), info.height - iy)]
    .reduce((a, c) => a.map((v, k) => v + c[k] / 3), [0, 0, 0]);
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1;
  for (let y = iy; y < info.height - iy; y++) for (let x = ix; x < info.width - ix; x++) {
    const [r, g, b] = px(x, y);
    if (Math.abs(r - bg[0]) + Math.abs(g - bg[1]) + Math.abs(b - bg[2]) > 60) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
  }
  if (maxX < 0) return null;
  return { widthShare: +((maxX - minX + 1) / info.width).toFixed(2), heightShare: +((maxY - minY + 1) / info.height).toFixed(2) };
}

const browser = await chromium.launch();

// 1. Home sections
result.home = {};
for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [1024, 1366]]) {
  const { context, page } = await open(browser, w, h, "/");
  await walk(page);
  result.home[`${w}x${h}`] = await page.evaluate(() => {
    const blocks = [...document.querySelectorAll(".showroom-home > *"), document.querySelector("footer")].filter(Boolean);
    return blocks.map(el => {
      const r = el.getBoundingClientRect();
      const heading = el.querySelector("h1, h2, h3, [class*=eyebrow], p")?.textContent?.trim().replace(/\s+/g, " ").slice(0, 48) ?? "";
      return { name: String(el.className).split(" ").find(c => c.startsWith("showroom-")) || el.tagName.toLowerCase(), top: Math.round(r.top + scrollY), height: Math.round(r.height), heading };
    });
  });
  if (w === 390) {
    result.homePhrases = await page.evaluate(() => {
      const text = document.body.innerText;
      const count = re => (text.match(re) || []).length;
      return {
        "Dar es Salaam": count(/Dar es Salaam/g),
        "Shop All Products": count(/Shop All Products/gi),
        "Pay on delivery / pay when it arrives": count(/pay on delivery|pay when (your order|it) arrives/gi),
        eyebrowsWithLine: document.querySelectorAll(".showroom-eyebrow, [class*='eyebrow']").length,
      };
    });
    result.homeFirstShelfCard = await page.evaluate(() => {
      const card = document.querySelector(".showroom-shelf a[href*='/product/'], [class*=shelf] a[href*='/product/']");
      return card ? Math.round(card.getBoundingClientRect().top + scrollY) : null;
    });
  }
  await context.close();
}

// 2. Shop card anatomy and badges
result.shop = {};
for (const [w, h] of [[320, 568], [390, 844], [768, 1024], [820, 1180], [1024, 1366]]) {
  const { context, page } = await open(browser, w, h, "/shop");
  await walk(page);
  const info = await page.evaluate(() => {
    const links = [...document.querySelectorAll("main a[href*='/product/']")];
    const cards = [];
    for (const a of links) {
      const card = a.closest("article, li") || a;
      if (!cards.includes(card)) cards.push(card);
    }
    const first = cards[0];
    const img = first?.querySelector("img");
    const cr = first?.getBoundingClientRect(), ir = img?.closest("div")?.getBoundingClientRect();
    const lefts = new Set(cards.slice(0, 8).map(c => Math.round(c.getBoundingClientRect().left)));
    const text = document.querySelector("main")?.innerText ?? "";
    return {
      cardsShown: cards.length,
      columns: lefts.size,
      card: cr && { w: Math.round(cr.width), h: Math.round(cr.height) },
      photoBox: ir && { x: ir.left, y: ir.top + scrollY, w: Math.round(ir.width), h: Math.round(ir.height) },
      bestSellerBadges: (text.match(/best seller/gi) || []).length,
      onlyLeft: (text.match(/only \d+ left/gi) || []).length,
    };
  });
  if (info.photoBox) {
    await page.evaluate(y => scrollTo({ top: y - 120, behavior: "instant" }), info.photoBox.y);
    await wait(400);
    const box = await page.evaluate(() => {
      const card = document.querySelector("main article.product-tile");
      // Hide the corner badge for the measurement only (local copy).
      card.querySelectorAll(":scope > .pointer-events-none").forEach(el => { el.style.visibility = "hidden"; });
      const r = card.querySelector(':scope > a[aria-hidden="true"]').getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    });
    info.photoBox = { w: Math.round(box.width), h: Math.round(box.height) };
    info.productFillsPhotoBox = await fill(page, box);
    const cardBox = await page.evaluate(() => {
      const a = document.querySelector("main a[href*='/product/']");
      const r = (a.closest("article, li") || a).getBoundingClientRect();
      return { x: r.left, y: r.top, width: r.width, height: r.height };
    });
    const f = await fill(page, cardBox);
    info.productShareOfCardArea = info.productFillsPhotoBox && +((info.productFillsPhotoBox.widthShare * box.width * info.productFillsPhotoBox.heightShare * box.height) / (cardBox.width * cardBox.height)).toFixed(2);
    info.cardInkBox = f;
  }
  result.shop[`${w}x${h}`] = info;
  await context.close();
}

// 3. Product page: photo box and fill
result.product = {};
for (const [w, h] of [[320, 568], [390, 844], [844, 390], [768, 1024]]) {
  const { context, page } = await open(browser, w, h, `/product/${product.slug}`);
  const box = await page.evaluate(() => {
    const img = [...document.querySelectorAll("main img")].find(i => i.getBoundingClientRect().width > 80);
    // The rounded frame around the photo; hide the Zoom button inside it for the measurement only.
    let frame = img?.parentElement;
    while (frame && !/rounded/.test(String(frame.className))) frame = frame.parentElement;
    frame?.querySelectorAll("button, a").forEach(el => { if (!el.contains(img)) el.style.visibility = "hidden"; });
    const r = frame?.getBoundingClientRect();
    return r && { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  result.product[`${w}x${h}`] = { photoBox: box && { w: Math.round(box.width), h: Math.round(box.height), top: Math.round(box.y) }, fill: box ? await fill(page, box) : null,
    priceShownTimesOnFirstScreen: await page.evaluate(() => {
      const els = [...document.querySelectorAll("body *")].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && /34,000/.test(n.textContent)));
      return els.filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }).length;
    }) };
  await context.close();
}

// 4. Main call-to-action on each page at 390
const ctas = [
  ["/", "Shop All Products", false], ["/shop", "Filter & Sort", false], [`/product/${product.slug}`, "Add To Cart", false],
  ["/cart", "Checkout", true], ["/checkout", "Continue To Delivery", true], ["/track-order", "Track Order", false],
  ["/contact", "Track Your Order", false], ["/this-page-does-not-exist", "Back To The Shop", false],
];
result.ctas = [];
for (const [url, label, cart] of ctas) {
  const { context, page } = await open(browser, 390, 844, url, cart);
  const style = await page.evaluate(label => {
    const el = [...document.querySelectorAll("a, button")].find(e => e.textContent.trim().replace(/\s+/g, " ").startsWith(label) && e.getBoundingClientRect().width > 0);
    if (!el) return null;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { background: cs.backgroundImage !== "none" ? cs.backgroundImage.slice(0, 90) : cs.backgroundColor, radius: cs.borderRadius, height: Math.round(r.height), width: Math.round(r.width), weight: cs.fontWeight, size: cs.fontSize, font: cs.fontFamily.split(",")[0] };
  }, label);
  result.ctas.push({ page: url, label, ...style });
  await context.close();
}

// 5. Drawer checkout button
{
  const { context, page } = await open(browser, 390, 844, `/product/${product.slug}`, true);
  await page.locator('[data-qa-anchor="cart"]').first().tap();
  await wait(1200);
  const style = await page.evaluate(() => {
    const el = [...document.querySelectorAll('[role="dialog"] a, [role="dialog"] button, dialog a, dialog button')].find(e => /^Checkout/.test(e.textContent.trim()));
    if (!el) return null;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { background: cs.backgroundImage !== "none" ? cs.backgroundImage.slice(0, 90) : cs.backgroundColor, radius: cs.borderRadius, height: Math.round(r.height), weight: cs.fontWeight, size: cs.fontSize };
  });
  result.ctas.push({ page: "cart drawer", label: "Checkout", ...style });
  await context.close();
}

await browser.close();
const target = path.resolve(here, "../evidence/details.json");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result, null, 1));
