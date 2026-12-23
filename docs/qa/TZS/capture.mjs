// TZS-LABEL visual check: every storefront money surface, EN + SW, 320 / 360 / 390 / 1440.
//
// LOCAL ONLY. Every request that is not the local build (127.0.0.1:3403) or the local
// Supabase stack (127.0.0.1:54321) is aborted, and the page-view beacon (/api/events) is
// dropped too, so the run writes nothing anywhere. No order is placed: the receipt is the
// checkout's own saved-receipt screen (/checkout#received) fed a real LOCAL demo order, and
// Track Order looks that order up with the read-only (`stable`) jojo_track_order.
//
//   . ./scripts/dev/Use-LocalSupabase.ps1
//   node docs/qa/TZS/capture.mjs <receipt.json> [en|sw]
//
// For every element that shows "TZS <amount>" it records:
//   lines    - how many lines label + amount occupy (must be 1: the label never wraps away)
//   clipped  - the element or a near ancestor hides overflowing text (ellipsis/hidden)
//   pastEdge - pokes past the viewport without a horizontal scroller to hold it
//   delta    - the same element re-measured after swapping the text back to "TSh" in place:
//              width change, line change and the change in its row's height. This isolates
//              exactly what the wider label did to the layout.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const DB = "http://127.0.0.1:54321";
assert.equal((process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, ""), DB, "Run . ./scripts/dev/Use-LocalSupabase.ps1 first");

const [receiptFile, only] = process.argv.slice(2);
assert.ok(receiptFile, "usage: node capture.mjs <receipt.json> [en|sw]");
const receipt = JSON.parse(readFileSync(receiptFile, "utf8").replace(/^﻿/, ""));
const OUT = process.env.TZS_OUT ?? join(tmpdir(), "jojo-tzs");
mkdirSync(OUT, { recursive: true });

const SIZES = [[320, 568], [360, 640], [390, 844], [1440, 900]]
  .filter(([w]) => !process.env.TZS_SIZES || process.env.TZS_SIZES.split(",").includes(String(w)));
const LANGS = only ? [only] : ["en", "sw"];
/** The three priciest PUBLISHED products in bulk: the widest line totals and a seven-digit subtotal. */
const CART = [{ sku: "EP20-A02", quantity: 20 }, { sku: "EP04-B02", quantity: 10 }, { sku: "EP09-A02", quantity: 5 }];
const PDP = "/product/zaptic-antiseptic-5lt"; // TZS 50,000, the priciest published product locally
const path = (lang, p) => (lang === "sw" ? "/sw" + (p === "/" ? "" : p) : p);
const wait = ms => new Promise(r => setTimeout(r, ms));

async function open(browser, [width, height], lang, { cart = null, withReceipt = false } = {}) {
  const phone = width < 640;
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone,
    reducedMotion: "reduce", locale: "en-GB", timezoneId: "Africa/Dar_es_Salaam",
  });
  const blocked = [];
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === BASE && url.pathname === "/api/events") return route.abort();
    if (url.origin === BASE || url.origin === DB || url.protocol === "data:") return route.continue();
    blocked.push(url.href);
    return route.abort();
  });
  await context.addInitScript(([lang, cart, receipt]) => {
    try {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      if (cart && !sessionStorage.getItem("__tzs_seeded")) {
        localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
        sessionStorage.setItem("__tzs_seeded", "1");
      }
      if (receipt) sessionStorage.setItem("jojo-usafi.receipt.v1", JSON.stringify(receipt));
    } catch {}
  }, [lang, cart, withReceipt ? receipt : null]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e).slice(0, 200)));
  return { context, page, blocked, errors };
}

async function go(page, url, settle = 1200) {
  await page.goto(BASE + url, { waitUntil: "load", timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await wait(settle);
}

/** Measure every visible "TZS <amount>"; then swap to TSh in place, re-measure, swap back. */
async function measure(page, scope = "body") {
  return page.evaluate(scope => {
    const root = document.querySelector(scope) ?? document.body;
    const MONEY = /TZS\s*\d[\d,]*/;
    const vw = innerWidth;
    const visible = el => {
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return false;
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
        const s = getComputedStyle(n);
        if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) < 0.05) return false;
      }
      return !el.closest("[aria-hidden=true],[inert],.sr-only");
    };
    // Smallest elements whose text holds both the label and the amount.
    const els = [...root.querySelectorAll("*")].filter(el =>
      MONEY.test(el.textContent.replace(/\s+/g, " ")) &&
      ![...el.children].some(c => MONEY.test(c.textContent.replace(/\s+/g, " "))) && visible(el));
    /** A Range over just "TZS <amount>" inside el, even when the two sit in separate spans. */
    const moneyRange = el => {
      const nodes = []; const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) nodes.push(walker.currentNode);
      const text = nodes.map(n => n.nodeValue).join("");
      const m = /TZS\s*\d[\d,]*/.exec(text);
      const range = document.createRange();
      if (!m) { range.selectNodeContents(el); return range; }
      let offset = 0;
      const at = index => { for (const n of nodes) { if (index <= offset + n.nodeValue.length) return [n, index - offset]; offset += n.nodeValue.length; } };
      offset = 0; const [sn, so] = at(m.index);
      offset = 0; const [en, eo] = at(m.index + m[0].length);
      range.setStart(sn, so); range.setEnd(en, eo);
      return range;
    };
    const countLines = range => {
      const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
      const rows = [];
      for (const r of rects) {
        const row = rows.find(x => Math.min(x.bottom, r.bottom) - Math.max(x.top, r.top) > 0.5 * Math.min(x.bottom - x.top, r.height));
        if (row) { row.top = Math.min(row.top, r.top); row.bottom = Math.max(row.bottom, r.bottom); } else rows.push({ top: r.top, bottom: r.bottom });
      }
      return rows.length;
    };
    /** 2+ means the unit and its own amount sit on different lines (the defect). */
    const split = el => countLines(moneyRange(el));
    const lines = el => {
      const range = document.createRange(); range.selectNodeContents(el);
      const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
      const rows = [];
      for (const r of rects) {
        const row = rows.find(x => Math.min(x.bottom, r.bottom) - Math.max(x.top, r.top) > 0.5 * Math.min(x.bottom - x.top, r.height));
        if (row) { row.top = Math.min(row.top, r.top); row.bottom = Math.max(row.bottom, r.bottom); } else rows.push({ top: r.top, bottom: r.bottom });
      }
      return rows.length;
    };
    const clipped = el => {
      for (let n = el, i = 0; n && i < 4; n = n.parentElement, i++) {
        const s = getComputedStyle(n);
        if ((s.textOverflow === "ellipsis" || /hidden|clip/.test(s.overflowX)) && n.scrollWidth > n.clientWidth + 1) return true;
      }
      return false;
    };
    const scroller = el => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX)) return true; return false; };
    const row = el => el.closest("li, article, .tile-actions, dd, [data-pdp-bar], [data-checkout-bar], a, div") ?? el.parentElement;
    const snap = el => {
      const r = el.getBoundingClientRect();
      return { w: +r.width.toFixed(1), need: el.scrollWidth, split: split(el) > 1, lines: lines(el), clipped: clipped(el), pastEdge: (r.right > vw + 1 || r.left < -1) && !scroller(el), rowH: +row(el).getBoundingClientRect().height.toFixed(1) };
    };
    const swap = (from, to) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const re = new RegExp("\\b" + from + "\\b", "g");
      while (walker.nextNode()) if (walker.currentNode.nodeValue.includes(from)) walker.currentNode.nodeValue = walker.currentNode.nodeValue.replace(re, to);
    };
    const now = els.map(snap);
    swap("TZS", "TSh");
    const before = els.map(snap);
    swap("TSh", "TZS");
    const html = document.documentElement.outerHTML;
    return {
      tshOnPage: /\btshs?\b/i.test(document.body.innerText) || /\btshs?\b/i.test(html),
      items: els.map((el, i) => ({
        text: el.textContent.replace(/\s+/g, " ").trim().slice(0, 60),
        font: getComputedStyle(el).fontSize,
        ...now[i],
        delta: { w: +(now[i].w - before[i].w).toFixed(1), lines: now[i].lines - before[i].lines, rowH: +(now[i].rowH - before[i].rowH).toFixed(1) },
      })),
      overflowX: document.documentElement.scrollWidth - vw,
    };
  }, scope);
}

async function shot(page, name, opts = {}) {
  const file = join(OUT, name + ".png");
  mkdirSync(join(file, ".."), { recursive: true });
  if (opts.locator) await opts.locator.screenshot({ path: file, scale: "css", animations: "disabled" });
  else await page.screenshot({ path: file, fullPage: !!opts.full, scale: "css", animations: "disabled" });
  return file;
}

const results = [];
const browser = await chromium.launch();
try {
  for (const lang of LANGS) for (const size of SIZES) {
    const [W] = size;
    const tag = `${lang}-${W}`;
    const record = async (state, page, scope, extra = {}) => {
      const m = await measure(page, scope);
      results.push({ lang, width: W, state, ...m, ...extra });
      // A longer note may wrap AFTER its price ("5LT · TZS 50,000 / each"); that is not a defect.
      const bad = m.items.filter(i => i.split || i.clipped || i.pastEdge);
      const moved = m.items.filter(i => i.delta.lines !== 0 || Math.abs(i.delta.rowH) > 0.5);
      console.log(`${tag} ${state.padEnd(14)} prices ${String(m.items.length).padStart(2)}  problems ${bad.length}  layout-moved ${moved.length}  TSh ${m.tshOnPage ? "YES" : "no"}  overflowX ${m.overflowX}`);
      return m;
    };

    // 1-3. Home hero list + shelf, Shop cards (empty cart).
    {
      const { context, page, blocked } = await open(browser, size, lang);
      await go(page, path(lang, "/"));
      const hero = page.locator(".showroom-stand-list");
      if (await hero.isVisible()) {
        await hero.scrollIntoViewIfNeeded(); await wait(300);
        await record("home-hero", page, ".showroom-stand-list");
        await shot(page, `${tag}/home-hero`, { locator: hero });
      } else results.push({ lang, width: W, state: "home-hero", note: "stand list not shown at this width" });
      const shelf = page.locator("#featured-products");
      await shelf.scrollIntoViewIfNeeded(); await wait(500);
      await record("home-shelf", page, "#featured-products");
      await shot(page, `${tag}/home-shelf`, { locator: shelf });
      await go(page, path(lang, "/shop"));
      const firstCard = page.locator(".product-tile").first();
      await firstCard.scrollIntoViewIfNeeded(); await wait(300);
      await record("shop-cards", page, "[data-qa='product-grid']");
      await shot(page, `${tag}/shop-cards`);
      if (blocked.length) results.push({ lang, width: W, state: "blocked", blocked });
      await context.close();
    }

    // 4-5. Product page price block, then the phone sticky bar (not in cart).
    {
      const { context, page } = await open(browser, size, lang);
      await go(page, path(lang, PDP));
      const price = page.locator(".pdp-price");
      await price.scrollIntoViewIfNeeded(); await wait(300);
      await record("pdp-price", page, ".pdp-price");
      await shot(page, `${tag}/pdp-price`, { locator: price });
      if (W < 640) {
        await page.evaluate(() => { const a = document.querySelector(".pdp-actions"); scrollTo(0, scrollY + a.getBoundingClientRect().bottom + 240); });
        await wait(900);
        const bar = page.locator("[data-pdp-bar][data-visible=true]");
        if (await bar.count()) { await record("pdp-bar", page, "[data-pdp-bar]"); await shot(page, `${tag}/pdp-bar`); }
        else results.push({ lang, width: W, state: "pdp-bar", note: "bar did not appear" });
      }
      await context.close();
    }

    // 6-9. With the seven-digit cart: sticky bar in cart, drawer, cart page, checkout.
    {
      const { context, page } = await open(browser, size, lang, { cart: CART });
      if (W < 640) {
        await go(page, path(lang, PDP));
        await page.evaluate(() => { const a = document.querySelector(".pdp-actions"); scrollTo(0, scrollY + a.getBoundingClientRect().bottom + 240); });
        await wait(900);
        if (await page.locator("[data-pdp-bar][data-visible=true]").count()) { await record("pdp-bar-cart", page, "[data-pdp-bar]"); await shot(page, `${tag}/pdp-bar-cart`); }
        else results.push({ lang, width: W, state: "pdp-bar-cart", note: "bar did not appear" });
      }
      await go(page, path(lang, "/shop"));
      await page.evaluate(() => scrollTo(0, 0));
      await page.locator("[data-qa-anchor='cart']").first().click();
      await page.getByRole("dialog").first().waitFor({ state: "visible", timeout: 10000 });
      await wait(900);
      await record("cart-drawer", page, "[role=dialog]");
      await shot(page, `${tag}/cart-drawer`);
      await go(page, path(lang, "/cart"));
      await record("cart-page", page, "main");
      await shot(page, `${tag}/cart-page`, { full: true });
      await go(page, path(lang, "/checkout"), 2200);
      await record("checkout", page, "body");
      await shot(page, `${tag}/checkout`, { full: true });
      await context.close();
    }

    // 10-11. Receipt (saved-receipt screen) and Track Order for the same local demo order.
    {
      const { context, page } = await open(browser, size, lang, { withReceipt: true });
      await go(page, path(lang, "/checkout#received"), 1800);
      await record("receipt", page, "main");
      await shot(page, `${tag}/receipt`, { full: true });
      await go(page, path(lang, "/track-order?order=" + encodeURIComponent(receipt.order.orderNumber)), 3000);
      await record("track-order", page, "main");
      await shot(page, `${tag}/track-order`, { full: true });
      await context.close();
    }
  }
} finally {
  await browser.close();
  const file = join(OUT, `results${only ? "-" + only : ""}.json`);
  writeFileSync(file, JSON.stringify(results, null, 1));
  console.log("results ->", file);
}
