#!/usr/bin/env node
/*
 * Pictures of the laptop items left alone on purpose (unsure whether they are exceptions, or
 * owned by another team), for the report. Local only; NO orders: the checkout-recovery picture
 * switches the browser offline before Place Order, and the page then stops before sending
 * anything (CheckoutView: "if (!navigator.onLine) ... CHECKOUT_UNCERTAIN; return").
 *   . ./scripts/dev/Use-LocalSupabase.ps1
 *   node docs/qa/LAPTOP-STYLE/tools/uncertain.mjs [out-dir]
 */
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "http://127.0.0.1:3403", DB = "http://127.0.0.1:54321";
const OUT = process.argv[2] ?? "docs/qa/LAPTOP-STYLE/pictures";
mkdirSync(OUT, { recursive: true });
const PRODUCT = "/product/multix-multipurpose-detergent-lemon-fresh-5lt";
const SOLD_OUT = "/product/ozone-liquid-laundry-detergent-ocean-breeze-5lt";
const CART = [{ sku: "EP01-A02", quantity: 2 }, { sku: "EP05-A03", quantity: 1 }];

async function open(browser, name, [w, h], cart, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", serviceWorkers: "block", ...extra });
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
    if (![BASE, DB].includes(u.origin) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
    if (name === "webkit" && r.request().resourceType() === "document") {
      const res = await r.fetch(); const hd = { ...res.headers() };
      for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
      return r.fulfill({ response: res, headers: hd });
    }
    return r.continue();
  });
  await ctx.addInitScript(cart => {
    if (sessionStorage.getItem("qa")) return; sessionStorage.setItem("qa", "1");
    localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
  }, cart);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  return { ctx, page };
}
const go = async (page, path) => { await page.goto(BASE + path, { waitUntil: "networkidle" }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700); };
const vis = (page, sel) => page.locator(sel).filter({ visible: true }).first();
/** A picture of one element with some of the page around it. */
async function around(page, sel, file, pad = 24) {
  const el = vis(page, sel);
  await el.scrollIntoViewIfNeeded();
  const b = await el.boundingBox();
  const vp = page.viewportSize();
  const x = Math.max(0, b.x - pad), y = Math.max(0, b.y - pad);
  await page.screenshot({ path: `${OUT}/${file}.jpg`, type: "jpeg", quality: 80, animations: "disabled", caret: "hide",
    clip: { x, y, width: Math.min(vp.width - x, b.width + pad * 2), height: Math.min(vp.height - y, b.height + pad * 2) } });
  console.log(`${OUT}/${file}.jpg`);
}
const style = (page, sel) => vis(page, sel).evaluate(e => { const c = getComputedStyle(e); return `${c.backgroundColor} | ${c.color} | ${c.fontWeight} ${c.fontSize} ${c.fontFamily.split(",")[0]}`; });

const notes = {};
const c = await chromium.launch();
{
  // 1. Product page, sold out: the navy "Out Of Stock" badge next to "Price & Size" (laptops only).
  const { ctx, page } = await open(c, "chromium", [1440, 900], CART);
  await go(page, SOLD_OUT);
  notes.soldOutBadge = await style(page, ".pdp-price-head > span");
  await around(page, ".pdp-price", "uncertain-sold-out-badge-1440-en");
  // 2. Home hero: the "On the stand" list (Showroom.tsx, QA's file this round).
  await go(page, "/");
  notes.heroStandPrice = await style(page, ".showroom-stand-list a strong");
  await around(page, ".showroom-stand-list", "uncertain-hero-stand-list-1440-en", 16);
  await ctx.close();
}
{
  // 3. Checkout, "we are checking your order" screen (OrderRecovery). Offline before Place Order: nothing is sent.
  const { ctx, page } = await open(c, "chromium", [1440, 900], CART);
  await go(page, "/checkout");
  await page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1);
  await page.fill("#fullName", "Laptop Style Shopper");
  await page.fill("#phone", "0712000000");
  const options = page.locator("#zoneSlug-options [role=option]");
  if (!(await options.filter({ visible: true }).count())) await page.locator("#zoneSlug").click();
  await options.filter({ visible: true }).first().click();
  await page.fill("#address", "Laptop style street");
  await page.locator("#address").blur();
  await page.waitForFunction(() => !document.querySelector("#zoneSlug")?.disabled);
  const place = vis(page, '[data-qa-anchor="checkout-place-order"], #checkout-form button[type=submit]');
  await page.waitForFunction(el => !el.disabled, await place.elementHandle());
  await page.waitForTimeout(600);
  await ctx.setOffline(true);
  if (await page.evaluate(() => navigator.onLine)) throw Error("still online: not pressing Place Order");
  await place.click();
  await vis(page, '[data-qa-anchor="checkout-recovery"]').waitFor();
  await page.waitForTimeout(500);
  notes.recoveryTotal = await style(page, '[data-qa-anchor="submitted-total"]');
  notes.recoveryButton = await style(page, '[data-qa-anchor="checkout-recover"]');
  await around(page, '[data-qa-anchor="checkout-recovery"]', "uncertain-checkout-recovery-1440-en", 16);
  await ctx.close(); // never back online: the saved attempt goes with the closed browser
}
{
  // 4. Photo zoom close button: only touch screens open the zoom (the opener is lg:hidden for a mouse).
  const { ctx, page } = await open(c, "chromium", [1440, 900], CART, { hasTouch: true });
  await go(page, PRODUCT);
  const opener = page.locator('[data-pdp="zoom"]').filter({ visible: true });
  if (await opener.count()) {
    await opener.first().click();
    await vis(page, '[role=dialog][aria-modal=true] button').waitFor();
    await page.waitForTimeout(600);
    notes.zoomClose = await style(page, '[role=dialog][aria-modal=true] button');
    await page.screenshot({ path: `${OUT}/uncertain-photo-zoom-touch-1440-en.jpg`, type: "jpeg", quality: 75, animations: "disabled", clip: { x: 1440 - 420, y: 0, width: 420, height: 260 } });
    console.log(`${OUT}/uncertain-photo-zoom-touch-1440-en.jpg`);
  } else notes.zoomClose = "not shown: this browser's touch laptop does not report a coarse pointer";
  await ctx.close();
}
await c.close();
{
  // 5. WebKit at exactly 1024 with a classic scrollbar shows the tablet layout: its empty checkout keeps the tablet's navy button.
  const w = await webkit.launch();
  const { ctx, page } = await open(w, "webkit", [1024, 768], []);
  await go(page, "/checkout");
  notes.webkit1024EmptyCheckout = await style(page, "main a.storefront-action");
  await around(page, "main a.storefront-action", "uncertain-webkit-1024-empty-checkout-en", 120);
  await ctx.close();
  await w.close();
}
writeFileSync(`${OUT}/../logs/uncertain.json`, JSON.stringify(notes, null, 1));
console.log(JSON.stringify(notes, null, 1));
