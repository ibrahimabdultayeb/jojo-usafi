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
const sizes = [[320,568],[360,800],[390,844],[430,932],[768,1024],[820,1180],[1024,768],[1180,820],[1440,900],[1920,1080],[3440,1440]];
const browser = await chromium.launch();
const issues = [];
let checked = 0;
let switches = 0;
try {
  for (const lang of ["en", "sw"]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on("pageerror", e => issues.push(e.message));
    await page.goto(root + "?lang=" + lang);
    await page.waitForSelector("[data-grid] [aria-pressed]");
    assert.match(await page.locator("meta[name=robots]").getAttribute("content"), /noindex/);
    await page.evaluate(async () => {
      await document.fonts.ready;
      const images = Array.from(document.querySelectorAll("[data-grid] img"));
      for (const img of images) img.loading = "eager";
      await Promise.all(images.map(img => img.decode()));
    });
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      const data = await page.evaluate(async ({ lang, bySku, frames }) => {
        const errors = [];
        const rect = el => el.getBoundingClientRect();
        const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await tick();
        if (document.documentElement.scrollWidth > innerWidth) errors.push("page overflow");
        const grids = [...document.querySelectorAll("[data-grid]")];
        const cards = grids.flatMap(g => [...g.querySelectorAll("article")]);
        const check = (card, reason) => errors.push([card.dataset.density,card.dataset.sku,reason].join(" "));
        const outside = (box, parent) => box.left < parent.left - 1 || box.right > parent.right + 1 ||
          box.top < parent.top - 1 || box.bottom > parent.bottom + 1;
        function measure(c) {
          const box = rect(c);
          const price = c.querySelector("[data-size]");
          const add = c.querySelector("button[aria-busy]");
          const p = bySku[c.dataset.sku];
          const links = [...c.querySelectorAll("a")];
          if (!p || p.family_id !== c.dataset.family) throw Error("unknown product");
          if (links.length !== 2 || links.some(a => a.pathname !== (lang === "sw" ? "/sw" : "") + "/product/" + p.slug)) check(c,"link");
          if (price.textContent !== "TZS " + (p.effective_price_tzs ?? p.price_tzs).toLocaleString("en-US")) check(c,"amount");
          if (add.disabled !== !p.in_stock || !add.ariaLabel.includes(p.pack_size_label)) check(c,"add");
          const note = c.querySelector("[data-note]");
          if (note.dataset.note !== (!p.in_stock ? "out" : p.low_stock ? "low" : "empty")) check(c,"stock");
          const img = c.querySelector("img");
          if (!img || !img.src.endsWith(p.image_path)) check(c,"photo");
          else {
            const frame = rect(img.parentElement);
            const r = rect(img);
            const [w,h,x,y,pw,ph] = frames[p.sku];
            const pack = { left:r.x+r.width*x/w, top:r.y+r.height*y/h,
              right:r.x+r.width*(x+pw)/w, bottom:r.y+r.height*(y+ph)/h };
            if (outside(pack,frame) || Math.abs((pack.bottom-pack.top)/frame.height - .9) > .025) check(c,"pack fit");
          }
          for (const el of [...links, ...c.querySelectorAll("button")]) {
            const r = rect(el);
            if (r.width < 43.99 || r.height < 43.99 || outside(r,box)) check(c,"tap target");
          }
          for (const el of [links[1], price, note, ...c.querySelectorAll("[role=group] > *,button")]) {
            if (el.scrollWidth > el.clientWidth+1 || el.scrollHeight > el.clientHeight+1 || outside(rect(el), box)) check(c,"overflow " + el.textContent);
            const range = document.createRange();
            range.selectNodeContents(el);
            for (const r of range.getClientRects()) {
              if (outside(r,box) || ((el === note || el === price) && r.right > rect(add).left + 1 && r.bottom > rect(add).top + 1))
                check(c,"text " + el.textContent);
            }
          }
          return [box.height, rect(price).top - box.top, rect(add).top - box.top];
        }
        const original = cards.map(measure);
        for (const g of grids) {
          const row = new Map();
          if (new Set([...g.children].map(c => c.dataset.family)).size !== 48) errors.push("family coverage");
          for (const c of g.children) {
            const y = Math.round(rect(c).top);
            const positions = original[cards.indexOf(c)];
            if (row.has(y) && positions.some((v,i) => Math.abs(v-row.get(y)[i]) > 1)) check(c, "row mismatch");
            row.set(y, positions);
          }
        }
        const choices = cards.map(c => [...c.querySelectorAll("[aria-pressed]")]);
        let changes = 0;
        for (let step = 0; step < Math.max(...choices.map(a => a.length)); step++) {
          const expected = [];
          for (const [i, buttons] of choices.entries()) {
            if (!buttons[step]) continue;
            expected.push([i,buttons[step]]);
            buttons[step].click();
          }
          await tick();
          await Promise.all(cards.flatMap(c => c.getAnimations({subtree:true})).map(a => a.finished.catch(() => {})));
          for (const [i,button] of expected) {
            if (button.getAttribute("aria-pressed") !== "true" || bySku[cards[i].dataset.sku].pack_size_label !== button.innerText) check(cards[i],"selection");
            if (measure(cards[i]).some((v,k) => Math.abs(v-original[i][k]) > 1)) check(cards[i],"shift");
            changes++;
          }
        }
        return {errors, n:cards.length, changes};
      },{lang,bySku,frames});
      assert.equal(data.n,144);
      checked += data.n;
      switches += data.changes;
      issues.push(...data.errors.map(e => lang + " " + width + " " + e));
      console.log(lang,width,data.n,data.changes,"issues",data.errors.length, data.errors.slice(0,2));
    }
    await page.close();
  }
  console.log({checked,switches,issues:issues.length, first:issues.slice(0,5)});
  assert.equal(issues.length,0);
} finally {
  await browser.close();
}
