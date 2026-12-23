// Read-only local shelf and isolated Chromium cart. Requires next dev on 127.0.0.1:3402.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";

const root = "http://127.0.0.1:3402/dev/family-card";
const api = process.env.NEXT_PUBLIC_SUPABASE_URL;
assert.match(api, /^http:\/\/(localhost|127\.0\.0\.1):54321\/?$/);
const result = await fetch(new URL("/rest/v1/product_shelf?select=*", api), {
  headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }, redirect: "error",
});
assert.equal(result.status, 200);
const shelf = await result.json();
assert.equal(new Set(shelf.map(s => s.family_id)).size, 48);
assert.equal(shelf.length, 95);
const bySku = Object.fromEntries(shelf.map(s => [s.sku, s]));
const frames = JSON.parse(await readFile("src/components/product/card-frames.json", "utf8"));
const touch = process.argv.includes("--touch");
const widths = touch ? [320, 360, 390, 430, 820, 1180] : [320, 360, 390, 430, 820, 1180, 1440];
const browser = await chromium.launch();
const errors = [];
let cards = 0, rows = 0, worst = 0;
const firstLine = {};

// Measure the rendered text and controls, not just their outer cards.
async function measure({ bySku, frames, quantities, lang }) {
  const issues = [], spread = {}, states = { low: 0, out: 0, cart: 0 };
  const box = e => e.getBoundingClientRect();
  const textBox = e => {
    const range = document.createRange();
    range.selectNodeContents(e);
    return range.getClientRects()[0];
  };
  const contains = (a,b) => a.left <= b.left + .5 && a.right >= b.right - .5 &&
    a.top <= b.top + .5 && a.bottom >= b.bottom - .5;
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  await frame();
  await frame();
  await Promise.all(document.getAnimations().filter(a => a.effect.target?.closest("[data-grid]"))
    .map(a => a.finished.catch(() => {})));
  const grids = [...document.querySelectorAll("[data-grid]")];
  if (grids.length !== 3 || document.documentElement.scrollWidth > innerWidth) issues.push("grid or viewport");
  let count = 0, rows = 0, compactSize;
  for (const grid of grids) {
    const density = grid.dataset.grid;
    const compact = density === "compact";
    const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    if (compact && columns !== (innerWidth < 360 ? 2 : innerWidth < 600 ? 3 : innerWidth < 1280 ? 4 : 5)) issues.push("columns");
    const items = [...grid.children];
    if (items.length !== 48 || new Set(items.map(c => c.dataset.family)).size !== 48) issues.push("coverage");
    for (let i=0; i<items.length; i+=columns) {
      rows++;
      const tracks = {};
      for (const card of items.slice(i,i+columns)) {
        count++;
        const sku = card.dataset.sku, product = bySku[sku], q = quantities[sku] || 0;
        const fail = reason => issues.push([density,sku,reason].join(" "));
        const bounds = box(card);
        const [photo, name] = card.querySelectorAll("a");
        const price = card.querySelector("[data-size]");
        const note = card.querySelector("[data-note]");
        const img = photo.querySelector("img");
        const btn = card.querySelector('button[aria-busy]:not([inert]):not([inert] *)');
        const size = compact ? name.querySelector("span") : card.querySelector('[role="group"] > :first-child > span');
        const pill = card.querySelector("[data-open]");
        const qty = pill.dataset.open === "true";
        const slot = box(pill.parentElement);
        const corner = slot.top < box(photo).bottom && slot.left < box(photo).right;
        const mustUseCorner = density === "list" ? bounds.width < 316 : innerWidth < 600 || bounds.width < 232;
        if (corner !== mustUseCorner || (corner && !contains(box(photo),slot))) fail("corner");
        if (!corner && slot.left - box(price).right < 8) fail("price clearance");
        if (!contains(slot,box(pill)) || Math.abs(box(btn).right - slot.right) > .5) fail("pill anchor");
        if (qty !== !!q || (qty && Number(pill.querySelector('div > span > [aria-hidden="true"]').textContent) !== q)) fail("quantity");
        if (qty) {
          const minus = pill.querySelector("div button");
          const digits = textBox(pill.querySelector('div > span > [aria-hidden="true"]'));
          if (!contains(slot,digits) || box(minus).right > box(btn).left || digits.width > slot.width - 70) fail("adjuster");
        }
        const path = (lang === "sw" ? "/sw" : "") + "/product/" + product.slug;
        if (product.family_id !== card.dataset.family || photo.pathname !== path || name.pathname !== path) fail("link");
        if (!img?.src.endsWith(product.image_path) || !img.naturalWidth) fail("image");
        const expected = !product.in_stock ? "out" : product.low_stock ? "low" : "empty";
        if (expected !== "empty") states[expected]++;
        if (q) states.cart++;
        if (note.dataset.note !== expected || btn.disabled !== (!product.in_stock || q >= Math.min(99,product.available))) fail("stock");
        if (price.textContent !== "TZS " + (product.effective_price_tzs ?? product.price_tzs).toLocaleString("en-US")) fail("price");
        if (Math.abs(textBox(price.firstElementChild).bottom - textBox(price.lastElementChild).bottom)>3) fail("currency wrapped");
        if (compact) {
          if (Math.abs(box(photo).width-box(photo).height)>.5 || Math.abs(box(photo).width-bounds.width)>.5) fail("square");
          if ([360,390].includes(innerWidth) && bounds.height / bounds.width > 1.751) fail("aspect");
          if (size.textContent !== product.pack_size_label || box(name.querySelector("strong")).height !== 32) fail("name or size");
          const painted = getComputedStyle(btn.closest("[data-open]"),"::before");
          if (painted.height !== "36px" || (!q && painted.width !== "36px")) fail("painted size");
          if (i === 0) compactSize = [bounds.width,bounds.height];
        }
        if (box(note).width && (note.scrollWidth>note.clientWidth+1 || !contains(bounds,box(note)))) fail("tag");
        if (compact && box(note).width && box(note).right > box(btn).left + .5) fail("tag/button overlap");
        for (const el of [name,price,size,...card.querySelectorAll('[role="group"] > *')]) {
          if (!contains(bounds,box(el)) || el.scrollWidth > el.clientWidth+1 ||
            (!compact && el.scrollHeight > el.clientHeight+1)) fail("overflow " + el.innerText);
        }
        for (const el of card.querySelectorAll('a,button:not([inert]):not([inert] *)')) {
          if (box(el).width<43.99 || box(el).height<43.99 || !contains(bounds,box(el))) fail("tap target " + el.innerText);
        }
        const [w,h,x,y,pw,ph] = frames[sku];
        const r=box(img);
        const pack = {left:r.x+r.width*x/w,top:r.y+r.height*y/h,
          right:r.x+r.width*(x+pw)/w,bottom:r.y+r.height*(y+ph)/h};
        if (!contains(box(img.parentElement),pack)) fail("pack cropped");
        if (corner && pack.bottom > slot.top + (compact ? 4.5 : .5)) fail("pack under control");
        const positions = {
          top:bounds.top, bottom:bounds.bottom, photo:box(photo).bottom, pack:pack.bottom,
          name:textBox(name.querySelector("strong")).top, size:textBox(size).top,
          price:textBox(price.lastElementChild).top, plus:box(btn).top+box(btn).height/2,
        };
        for (const [key,value] of Object.entries(positions)) (tracks[key] ??= []).push(value);
      }
      for (const [key, values] of Object.entries(tracks)) {
        const delta = Math.max(...values) - Math.min(...values);
        spread[key] = Math.max(spread[key] || 0,delta);
        if (delta > .5) issues.push(`${density} row ${i/columns+1} ${key} ${delta}`);
      }
    }
  }
  return {count,rows,spread,issues,states,compactSize};
}

try {
  for (const lang of ["en", "sw"]) {
    for (const state of ["opening","stock","mixed","cart"]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion:"reduce", isMobile:touch, hasTouch:touch });
      page.on("pageerror", e => errors.push(e.message));
      const lines = shelf.filter((p,i) => p.in_stock && (state === "cart" || (state === "mixed" && i%2 && !p.low_stock)))
        .map(p => ({sku:p.sku,quantity:state === "mixed" ? 1 : Math.min(99,p.available)}));
      const quantities = Object.fromEntries(lines.map(l => [l.sku,l.quantity]));
      await page.addInitScript(lines => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(lines)),lines);
      await page.goto(root + "?lang=" + lang + (state === "opening" ? "" : "&stock=1"));
      await page.waitForSelector("[data-grid] [aria-pressed]");
      assert.match(await page.locator("meta[name=robots]").getAttribute("content"), /noindex/);
      await page.evaluate(async () => {
        await document.fonts.ready;
        const images = [...document.querySelectorAll("[data-grid] img")];
        for (const img of images) img.loading="eager";
        await Promise.all(images.map(img => img.decode()));
      });
      for (const width of widths) {
        await page.setViewportSize({width,height:844});
        const data = await page.evaluate(measure,{bySku,frames,quantities,lang});
        if (data.count !== 144) errors.push("missing cards");
        if (state === "mixed" && !Object.values(data.states).every(v=>v>0)) errors.push("missing states");
        cards += data.count;
        rows += data.rows;
        worst = Math.max(worst,...Object.values(data.spread));
        if (state === "opening") firstLine[width]=data.compactSize;
        errors.push(...data.issues.map(e => [lang,state,width,e].join(" ")));
        if (data.issues.length) console.log(lang,state,width,data.issues.length,data.issues.slice(0,8));
      }
      console.log(lang,state,{cards,rows,worst});
      await page.close();
    }
  }
  console.log({firstLine,cards,rows,worst,errors:errors.length,first:errors.slice(0,8)});
  assert.equal(errors.length,0);
} finally {
  await browser.close();
}
