#!/usr/bin/env node
/*
 * Button and price inventory of the storefront, with pictures. Local only:
 * http://127.0.0.1:3403 and the local Supabase; every other host is blocked.
 *
 *   . ./scripts/dev/Use-LocalSupabase.ps1
 *   node docs/qa/LAPTOP-STYLE/tools/inventory.mjs --mode=laptop --out=docs/qa/LAPTOP-STYLE/logs/before-laptop [--orders]
 *   node docs/qa/LAPTOP-STYLE/tools/inventory.mjs --mode=small  --out=docs/qa/LAPTOP-STYLE/logs/before-small  [--orders]
 *
 * laptop: 1024x768, 1440x900, 1920x1080. small: 390x844 (phone) and 820x1180 (tablet).
 * Options: --browsers=chromium,webkit --langs=en,sw --screens=home,search (only those screens)
 * --orders (Order Received: one LOCAL order
 * per browser and language, shopper "Laptop Style Shopper"; the receipt is then measured at
 * every size of the run by resizing the same page).
 * Records every filled main-style button (colour or gradient, text colour, font, corners,
 * height, shadow) and every price (amount font, TZS font, tabular figures) on each screen,
 * and saves full-page pictures (pop-ups: the screen) with motion off for stable comparisons.
 */
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = "http://127.0.0.1:3403", DB = "http://127.0.0.1:54321";
const arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const MODE = arg("mode", "laptop");
const OUT = arg("out", `docs/qa/LAPTOP-STYLE/logs/${MODE}`);
const BROWSERS = arg("browsers", "chromium,webkit").split(",");
const LANGS = arg("langs", "en,sw").split(",");
const ORDERS = process.argv.includes("--orders");
const ONLY = arg("screens", "") ? arg("screens", "").split(",") : null; // e.g. --screens=home,product
const SIZES = MODE === "laptop" ? [[1024, 768], [1440, 900], [1920, 1080]] : [[390, 844], [820, 1180]];
if (!/^http:\/\/(127\.0\.0\.1|localhost):54321\/?$/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) throw Error("run . ./scripts/dev/Use-LocalSupabase.ps1 first");
mkdirSync(`${OUT}/pictures`, { recursive: true });

const PRODUCT = "/product/multix-multipurpose-detergent-lemon-fresh-5lt";
const SOLD_OUT = "/product/ozone-liquid-laundry-detergent-ocean-breeze-5lt";
const CART = [{ sku: "EP01-A02", quantity: 2 }, { sku: "EP05-A03", quantity: 1 }];
const ORDER_FOR_TRACKING = arg("track-order", "JU-000244"); // a local order of the suite's shopper (phone 0712000000)

/** In the page: filled main-style buttons and every price, with their styles. */
function collect() {
  const vis = el => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity < 0.05) return false;
    }
    return true;
  };
  const label = el => (el.getAttribute("aria-label") || el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40);
  const cls = el => (typeof el?.className === "string" ? el.className : "").split(/\s+/)
    .filter(c => c && !/^(max-|min-|sm:|md:|lg:|xl:|2xl:|hover:|focus|active:|disabled:|motion|transition|duration|ease)/.test(c)).slice(0, 5).join(".");
  const family = cs => cs.fontFamily.split(",")[0].replace(/["']/g, "").replace(/^__|_[0-9a-f]{6,}$/g, "");
  const buttons = [];
  for (const el of document.querySelectorAll("a[href], button, [role=button]")) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const bg = cs.backgroundColor, img = cs.backgroundImage;
    const filled = (bg !== "rgba(0, 0, 0, 0)" && bg !== "rgb(255, 255, 255)") || img.includes("gradient");
    if (!filled || r.height < 36 || r.width < 90 || parseFloat(cs.borderTopLeftRadius) < 12 || !label(el)) continue;
    buttons.push({
      label: label(el), cls: cls(el), bg: img.includes("gradient") ? img.replace(/\s+/g, " ").slice(0, 70) : bg, color: cs.color,
      font: `${cs.fontWeight} ${cs.fontSize} ${family(cs)}`, radius: cs.borderTopLeftRadius, h: Math.round(r.height), w: Math.round(r.width),
      shadow: cs.boxShadow !== "none", y: Math.round(r.top + scrollY),
    });
  }
  const prices = [];
  for (const el of document.querySelectorAll("body *")) {
    if (el.closest("script, style, [aria-hidden=true] select, .sr-only")) continue;
    const t = el.textContent.trim().replace(/\s+/g, " ");
    if (!/^[−-]?\s?TZS\s?[\d,]{3,}$/.test(t) || !vis(el)) continue;
    if ([...el.children].some(c => /TZS\s?[\d,]{3,}/.test(c.textContent))) continue; // the innermost element holding both parts
    const tzsEl = [...el.querySelectorAll("*")].find(c => c.textContent.trim() === "TZS");
    const digits = [...el.querySelectorAll("*")].find(c => /\d/.test(c.textContent) && !/TZS/.test(c.textContent) && !c.children.length) ?? el;
    const a = getComputedStyle(digits), z = tzsEl ? getComputedStyle(tzsEl) : null;
    prices.push({
      text: t, amount: `${a.fontWeight} ${a.fontSize} ${family(a)}`, tzs: z ? `${z.fontWeight} ${z.fontSize} ${family(z)}` : "same as amount",
      tabular: a.fontVariantNumeric.includes("tabular"), where: cls(el) || cls(el.parentElement), y: Math.round(el.getBoundingClientRect().top + scrollY),
    });
  }
  return { buttons, prices };
}

async function context(browser, name, [w, h], lang, cart) {
  const touch = w < 1024;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce", serviceWorkers: "block" });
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
  await ctx.addInitScript(({ lang, cart }) => {
    if (sessionStorage.getItem("qa")) return; sessionStorage.setItem("qa", "1");
    localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
  }, { lang, cart });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  return { ctx, page };
}
const go = async (page, lang, path) => {
  await page.goto(BASE + (lang === "sw" ? "/sw" : "") + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
};
const vis = (page, sel) => page.locator(sel).filter({ visible: true }).first();

// Each screen: [name, cart ("full" or "empty"), steps]. Pop-ups take a screen picture, pages a full-page one.
const SCREENS = [
  ["home", "full", (p, l) => go(p, l, "/")],
  ["shop", "full", (p, l) => go(p, l, "/shop")],
  ["shop-empty", "full", (p, l) => go(p, l, "/shop?q=zzqxv")],
  ["product", "full", (p, l) => go(p, l, PRODUCT)],
  ["product-added", "full", async (p, l) => { await go(p, l, PRODUCT); await vis(p, ".pdp-add-row > button").click(); await p.waitForTimeout(900); }],
  ["product-sold-out", "full", (p, l) => go(p, l, SOLD_OUT)],
  ["search", "full", async (p, l) => {
    await go(p, l, "/");
    const toggle = p.locator('[data-qa-anchor="search-toggle"]').filter({ visible: true });
    if (await toggle.count()) await toggle.first().click(); else await vis(p, "header input[type=search]").click();
    await vis(p, 'form[data-qa-anchor="search"] input[type=search], header input[type=search]').fill("chap");
    await p.waitForTimeout(1500);
  }, "popup"],
  // With reduced motion the panel never gets data-settled: wait for the panel itself.
  ["menu", "full", async (p, l) => { await go(p, l, "/"); await vis(p, '[data-qa-anchor="menu"]').click(); await vis(p, ".slide-over-panel").waitFor(); await p.waitForTimeout(900); }, "popup"],
  ["drawer", "full", async (p, l) => { await go(p, l, PRODUCT); await vis(p, '[data-qa-anchor="cart"]').click(); await vis(p, ".slide-over-panel").waitFor(); await p.waitForTimeout(900); }, "popup"],
  ["drawer-empty", "empty", async (p, l) => { await go(p, l, "/"); await vis(p, '[data-qa-anchor="cart"]').click(); await vis(p, ".slide-over-panel").waitFor(); await p.waitForTimeout(900); }, "popup"],
  ["cart", "full", (p, l) => go(p, l, "/cart")],
  ["cart-empty", "empty", (p, l) => go(p, l, "/cart")],
  ["checkout", "full", async (p, l) => { await go(p, l, "/checkout"); await p.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1); await p.waitForTimeout(500); }],
  ["checkout-empty", "empty", (p, l) => go(p, l, "/checkout")],
  ["track", "full", (p, l) => go(p, l, "/track-order")],
  ["track-result", "full", async (p, l) => {
    await go(p, l, `/track-order?order=${ORDER_FOR_TRACKING}`);
    const result = p.locator('[data-qa-anchor="track-result"]');
    if (!(await result.filter({ visible: true }).count())) { await vis(p, "#phone").fill("0712000000"); await vis(p, "form button[type=submit]").click(); }
    await result.waitFor(); await p.waitForTimeout(700);
  }],
  ["contact", "full", (p, l) => go(p, l, "/contact")],
  ["not-found", "full", (p, l) => go(p, l, "/no-such-page")],
];

async function placeOrder(page, lang) {
  await go(page, lang, "/checkout");
  await page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1);
  await page.fill("#fullName", "Laptop Style Shopper");
  await page.fill("#phone", "0712000000");
  const bar = page.locator("[data-checkout-bar] button").filter({ visible: true });
  if (await bar.count()) { await bar.first().click(); await page.waitForTimeout(700); }
  const options = page.locator("#zoneSlug-options [role=option]");
  if (!(await options.filter({ visible: true }).count())) await page.locator("#zoneSlug").click();
  await options.filter({ visible: true }).first().click();
  await page.fill("#address", "Laptop style street");
  await page.locator("#address").blur();
  await page.waitForFunction(() => !document.querySelector("#zoneSlug")?.disabled);
  if (await bar.count()) { await bar.first().click(); await page.waitForTimeout(900); }
  const place = (await bar.count()) ? bar.first() : vis(page, '[data-qa-anchor="checkout-place-order"], #checkout-form button[type=submit]');
  await page.waitForFunction(el => !el.disabled, await place.elementHandle());
  await place.click();
  const number = page.locator('[data-qa-anchor="order-number"]');
  await number.waitFor({ timeout: 25000 });
  await page.waitForTimeout(900);
  return (await number.innerText()).trim();
}

const results = [], orders = [];
const shot = async (page, file, popup) => page.screenshot({ path: `${OUT}/pictures/${file}.jpg`, type: "jpeg", quality: 70, fullPage: !popup, animations: "disabled", caret: "hide" });
for (const name of BROWSERS) {
  const browser = await { chromium, webkit }[name].launch();
  for (const lang of LANGS) {
    for (const size of SIZES) {
      const tag = `${name}-${size.join("x")}-${lang}`;
      for (const [screen, cart, steps, popup] of SCREENS) {
        if (ONLY && !ONLY.includes(screen)) continue;
        const { ctx, page } = await context(browser, name, size, lang, cart === "full" ? CART : []);
        try {
          await steps(page, lang);
          const found = await page.evaluate(collect);
          results.push({ browser: name, size: size.join("x"), lang, screen, ...found });
          await shot(page, `${screen}-${tag}`, popup);
        } catch (e) { results.push({ browser: name, size: size.join("x"), lang, screen, error: e.message.split("\n")[0].slice(0, 160) }); console.log(`  ! ${screen} ${tag}: ${e.message.split("\n")[0].slice(0, 120)}`); }
        await ctx.close();
      }
      console.log(`done ${tag}`);
    }
    if (ORDERS) { // one local order; the receipt is then measured at every size by resizing
      const { ctx, page } = await context(browser, name, SIZES[0], lang, CART);
      try {
        const order = await placeOrder(page, lang);
        orders.push({ order, browser: name, lang });
        for (const size of SIZES) {
          await page.setViewportSize({ width: size[0], height: size[1] }); await page.waitForTimeout(900);
          results.push({ browser: name, size: size.join("x"), lang, screen: "order-received", order, ...(await page.evaluate(collect)) });
          await shot(page, `order-received-${name}-${size.join("x")}-${lang}`, false);
        }
      } catch (e) { results.push({ browser: name, lang, screen: "order-received", error: e.message.split("\n")[0].slice(0, 160) }); console.log(`  ! order-received ${name} ${lang}: ${e.message.split("\n")[0].slice(0, 120)}`); }
      await ctx.close();
    }
  }
  await browser.close();
}

// Distinct styles with one example each, for the report.
const distinct = (kind, sig) => {
  const map = new Map();
  for (const r of results) for (const x of r[kind] ?? []) {
    const k = sig(x);
    const e = map.get(k) ?? { count: 0, example: `${r.screen} ${r.browser} ${r.size} ${r.lang}: "${x.label ?? x.text}" (${x.cls || x.where || ""})`, screens: new Set() };
    e.count++; e.screens.add(r.screen); map.set(k, e);
  }
  return [...map].map(([k, e]) => ({ style: k, count: e.count, screens: [...e.screens].join(", "), example: e.example })).sort((a, b) => b.count - a.count);
};
const summary = {
  buttons: distinct("buttons", b => `${b.bg} | text ${b.color} | ${b.font} | radius ${b.radius} | shadow ${b.shadow}`),
  prices: distinct("prices", p => `amount ${p.amount}${p.tabular ? " tabular" : ""} | TZS ${p.tzs}`),
  orders, errors: results.filter(r => r.error).map(r => `${r.screen} ${r.browser} ${r.size ?? ""} ${r.lang}: ${r.error}`),
};
writeFileSync(`${OUT}/inventory.json`, JSON.stringify({ base: BASE, mode: MODE, when: new Date().toISOString(), summary, results }, null, 1));
console.log(`\n${results.length} screens. Button styles: ${summary.buttons.length}. Price styles: ${summary.prices.length}. Errors: ${summary.errors.length}. Orders: ${orders.map(o => o.order).join(", ") || "none"}`);
