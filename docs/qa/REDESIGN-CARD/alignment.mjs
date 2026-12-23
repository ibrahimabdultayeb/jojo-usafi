// Read-only development route. The high-price fixture is isolated in /dev/family-card.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3405";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const shelf = await fetch(origin + "/api/shelf?mode=search", { redirect: "error" });
const { products } = await shelf.json();
assert.equal(products.length, 95);
const widths = [320, 360, 390, 430, 768, 820, 1024, 1180, 1440, 1920];

function measure({ columns, stress }) {
  const box = el => el.getBoundingClientRect();
  const root = document.querySelector("main");
  const problems = {};
  const stats = {};
  let rows = 0, cards = 0, worst = 0;
  const gaps = {};
  const info = {};
  // A zero-height inline box sits on the text baseline.
  const base = el => {
    const i = document.createElement("i");
    i.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.appendChild(i);
    const y = box(i).top;
    i.remove();
    return y;
  };
  root.style.width = innerWidth >= 1024 ? "calc(min(100%,1320px) - 256px)" : "100%";
  root.style.maxWidth = "none";
  for (const [density, count] of Object.entries(columns)) {
    const grid = document.querySelector("[data-grid=" + density + "]");
    grid.style.gridTemplateColumns = "repeat(" + count + ",minmax(0,1fr))";
    grid.style.gap = innerWidth < 600 ? "10px" : "16px";
    const nodes = [...grid.children];
    if (nodes.length !== 48 || new Set(nodes.map(n => n.dataset.family)).size !== 48) throw Error("Incomplete grid");
    const heights = new Set();
    let reference;
    for (const [index, card] of nodes.entries()) {
      cards++;
      const q = s => card.querySelector(s);
      const rect = box(card);
      const id = density + "/" + count + "/" + card.dataset.sku;
      function fail(reason, details = "") {
        const bucket = problems[reason] ??= [];
        if (bucket.length < 3) bucket.push([id, details]);
      }
      const tag = q("[data-note]");
      stats[tag.dataset.note] = 1 + (stats[tag.dataset.note] || 0);
      const photo = q("a:first-child");
      const name = q("a[aria-label]");
      const amount = q('[data-size="regular"]');
      const price = amount.lastElementChild;
      const pill = q("[data-open]");
      const plus = pill.lastElementChild;
      const minus = pill.querySelector("button");
      const multi = [...card.querySelectorAll("[role=combobox], [aria-pressed]")].filter(el => el.offsetWidth);
      const size = multi[0]?.querySelector(".glide-select__label") ?? multi[0]?.querySelector("span") ?? q('[class*="single"]');
      const type = multi[0]?.getAttribute("role") || (multi.length ? "chips" : "one");
      const sizeBox = box(size);
      const controls = [...multi, plus];
      if (pill.dataset.open === "true") controls.push(minus);
      for (const button of controls) {
        const b = box(button);
        if (b.width < 43.99 || b.height < 43.99) fail("touch", [b.width,b.height]);
        if (!button.ariaLabel) fail("unnamed");
        if (b.left < rect.left - .5 || b.right > rect.right + .5) fail("outside");
        for (const other of controls) {
          if (other === button) continue;
          const a = box(other);
          if (Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > .5 &&
              Math.min(a.right,b.right)-Math.max(a.left,b.left) > .5) fail("overlap");
        }
      }
      if (box(photo).bottom > box(pill).top + .5 && box(photo).right > box(pill).left + .5) fail("photo overlap");
      if (box(tag).width && box(tag).right > box(q('[class*="frame"]')).left + .5) fail("tag overlap");
      if (box(tag).width && tag.scrollWidth > tag.clientWidth + 1) fail("tag text", tag.textContent);
      if (density !== "compact" && name.scrollHeight > name.clientHeight + 1) fail("name", name.innerText);
      if (box(amount).right > rect.right + .5) fail("price outside", box(amount).right - rect.right);
      if (size.scrollWidth > size.clientWidth + 1 || sizeBox.width === 0) fail("size clip", [size.textContent,size.clientWidth,size.scrollWidth]);
      const last = multi.at(-1) ?? size;
      if (box(last).right > box(amount).left + .5) fail("size and price overlap");
      if (box(pill).width + .5 < box(name).width) fail("bar width");
      if (stress && (!amount.textContent.includes("888,888") || pill.dataset.open !== "true" ||
          !pill.querySelector('span[aria-hidden=true]')?.textContent.includes("99"))) fail("fixture");
      if (!stress && tag.dataset.note === "out" && !plus.disabled) fail("sold out");
      const sizeY = base(size), amountY = base(price);
      const diff = +(sizeY - amountY).toFixed(2);
      gaps[type + ":" + diff] = (gaps[type + ":" + diff] || 0) + 1;
      const tracks = [rect.top, rect.height, box(name).top, sizeY, amountY, box(pill).top];
      if (index % count === 0) { reference = tracks; rows++; }
      const deviation = Math.max(...tracks.map((v, i) => Math.abs(v - reference[i])));
      worst = Math.max(worst, deviation);
      if (deviation > .5) fail("row", [type, tracks, reference]);
      if (Math.abs(diff) > .5) fail("baseline", [type,diff]);
      heights.add(+rect.height.toFixed(1));
    }
    info[density] = [count, Math.round(box(nodes[0]).width), ...heights];
  }
  return { problems, info, stats, cards, rows, worst, gaps };
}

for (const engine of [chromium, webkit]) {
  if (process.argv[2] && process.argv[2] !== engine.name()) continue;
  const browser = await engine.launch();
  const totals = { cases: 0, rows: 0, cards: 0, worst: 0 };
  try {
    for (const lang of ["en","sw"]) for (const stress of [false,true]) {
      if (process.argv[3] && lang !== process.argv[3]) continue;
      const ctx = await browser.newContext({ reducedMotion: "no-preference", serviceWorkers: "block" });
      const p = await ctx.newPage();
      await p.route("**/*", r => [origin,db].includes(new URL(r.request().url()).origin) ? r.continue() : r.abort());
      p.on("pageerror", e => { console.error(e.message); process.exitCode=1; });
      if (stress) await p.addInitScript(lines => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(lines)),
        products.map(p => ({sku:p.sku, quantity:99})));
      await p.goto(origin + "/dev/family-card?lang=" + lang + (stress ? "&stress=1" : "&stock=1"), { waitUntil:"domcontentloaded", timeout:90000 });
      await p.waitForFunction(() => document.querySelectorAll("[data-grid] [data-open] > button[aria-busy=false]").length === 144);
      await p.evaluate(() => document.fonts.ready);
      for (const width of widths) {
        await p.setViewportSize({ width, height: 910 });
        const columns = width < 600 ? { list:1, regular:2, compact:width < 360 ? 2 : 3 }
          : width < 1024 ? { list:2, regular:3, compact:4 } : { list:3, regular:4, compact:5 };
        const grids = [columns];
        if (width >= 600) grids.push({regular:width >= 1024 ? 3 : 2});
        for (const columns of grids) {
          await p.evaluate(columns => {
            for (const [density, count] of Object.entries(columns)) {
              const grid = document.querySelector("[data-grid=" + density + "]");
              grid.style.gridTemplateColumns = "repeat(" + count + ",minmax(0,1fr))";
              grid.style.gap = innerWidth < 600 ? "10px" : "16px";
            }
          }, columns);
          await p.waitForTimeout(150);
          const result = await p.evaluate(measure, {columns, stress});
          const {problems, stats, gaps, info} = result;
          const ok = Object.keys(problems).length === 0;
          console.log(ok ? "PASS" : "FAIL", lang, stress, width, JSON.stringify({info,stats,gaps,problems}));
          if (!ok) process.exitCode = 1;
          if (!stress) assert.ok(stats.low && stats.out);
          totals.cards += result.cards;
          totals.rows += result.rows;
          totals.cases++;
          totals.worst = Math.max(totals.worst, result.worst);
        }
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(engine.name(), totals);
}
