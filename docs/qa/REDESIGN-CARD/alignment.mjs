// Read-only development route. The high-price fixture is isolated in /dev/family-card.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

import {origin, localOnly} from "./loopback.mjs";
const shelf = await fetch(origin + "/api/shelf?mode=search", { redirect: "error" });
const { products } = await shelf.json();
assert.equal(products.length, 95);
const families = Object.groupBy(products.map(({ familyId, sku, packSize, price }) =>
  ({ familyId, sku, packSize, price })), p => p.familyId || p.sku);
assert.equal(Object.keys(families).length, 48);
const widths = [320, 360, 390, 430, 768, 820, 844, 1024, 1180, 1440, 1920];
if (process.argv[4]) assert.ok(widths.includes(Number(process.argv[4])));

// A clipped Range can already be ellipsized in WebKit. Measure a sibling with
// the same font and tracking but no width constraint or padding. Keep fractions.
async function checkPacks({ selector, families, stress }) {
  const box = el => el.getBoundingClientRect();
  const cards = [...document.querySelectorAll(selector)];
  const seen = new Set();
  const errors = {};
  const spare = {};
  const fail = (reason, sku, details) => {
    const group = errors[reason] ??= { count: 0, sku, details };
    group.count++;
  };
  function fit(el, text, kind, sku) {
    const style = getComputedStyle(el);
    const available = box(el).width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
    const copy = el.cloneNode(false);
    copy.textContent = text;
    copy.style.cssText = "position:absolute;visibility:hidden;display:block;width:max-content;" +
      "min-width:0;max-width:none;overflow:visible;white-space:nowrap;border:0;padding:0;animation:none";
    el.after(copy);
    const natural = box(copy).width;
    copy.remove();
    const room = available - natural;
    spare[kind] = Math.min(spare[kind] ?? Infinity, room);
    if (!natural || room < 0) fail(kind + " clipped", sku, { text, natural, available });
    else if (kind === "picker" && room < 3) fail("picker reserve", sku, { text, natural, available });
  }

  for (const card of cards) {
    const q = s => card.querySelector(s);
    const packs = families[card.dataset.family];
    const initial = card.dataset.sku;
    const trigger = q("[role=combobox]");
    const picker = trigger && box(trigger).width ? trigger : null;
    const chips = [...card.querySelectorAll("button[aria-pressed]")].filter(el => box(el).width);
    const single = q('[class*="single"]');
    const first = picker ?? chips[0] ?? single;
    const last = picker ?? chips.at(-1) ?? single;
    const bar = q("[data-open]");
    const amount = () => q('[data-size="regular"]');
    const tracks = () => [box(card).height, box(first).left, box(last).right, box(first).top,
      box(amount()).right, box(amount()).top, box(bar).top, box(bar).width, box(bar).height];
    const before = tracks();
    if (!packs?.some(pack => pack.sku === initial)) throw Error("Unknown card " + initial);

    async function select(pack) {
      if (card.dataset.sku === pack.sku) return;
      let choices = chips;
      if (picker) {
        picker.click();
        await Promise.resolve();
        const menu = document.getElementById(picker.getAttribute("aria-controls"));
        choices = [...menu.querySelectorAll("[role=option]")];
      }
      const choice = choices.find(el => el.querySelector(".glide-select__name, span").textContent === pack.packSize);
      if (!choice) throw Error("Missing choice " + pack.sku);
      choice.click();
      await Promise.resolve();
      if (card.dataset.sku !== pack.sku) throw Error("Selection failed " + pack.sku);
    }

    for (const pack of packs) {
      await select(pack);
      const { sku, packSize } = pack;
      seen.add(sku);
      const label = picker?.querySelector(".glide-select__label") ??
        chips.find(el => el.getAttribute("aria-pressed") === "true")?.firstElementChild ?? single;
      const price = amount();
      const expected = (stress ? 888888 : pack.price).toLocaleString("en-US");
      if (label?.textContent !== packSize || price.textContent.trim() !== "TZS " + expected) {
        fail("wrong size or price", sku, [label?.textContent, price.textContent]);
      }
      // Check every label even when the most expensive SKU has a shorter name.
      if (picker) {
        for (const option of packs) fit(label, option.packSize, "picker", sku);
      } else if (chips.length) {
        for (const chip of chips) {
          fit(chip.firstElementChild, chip.textContent, "chip", sku);
          const group = box(chip.parentElement);
          if (box(chip).left < group.left || box(chip).right > group.right) fail("hidden chip", sku);
        }
      } else fit(single, packSize, "single", sku);
      if (box(last).right > box(price).left || box(price).right > box(card).right ||
          box(price).bottom > box(bar).top) fail("price collision", sku);
      if (tracks().some((v, i) => Math.abs(v - before[i]) > .5)) fail("movement", sku, [before, tracks()]);
    }
    await select(packs.find(pack => pack.sku === initial));
  }
  return { errors, spare, skus: seen.size, families: cards.length };
}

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
  root.style.transition = "none";
  root.style.width = innerWidth >= 1024 ? "calc(min(100%,1320px) - 256px)" : "100%";
  root.style.maxWidth = "none";
  for (const [density, count] of Object.entries(columns)) {
    const grid = document.querySelector("[data-grid=" + density + "]");
    grid.style.transition = "none";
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
      const size = multi[0]?.querySelector(".glide-select__label, [aria-pressed] > span") ?? q('[class*="single"]');
      const type = multi[0]?.getAttribute("role") || (multi.length ? "chips" : "one");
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
      if (box(tag).width && box(tag).bottom > box(q('[class*="frame"]')).top + .5 && box(tag).right > box(q('[class*="frame"]')).left + .5) fail("tag overlap");
      if (box(tag).width && tag.scrollWidth > tag.clientWidth + 1) fail("tag text", tag.textContent);
      if (density !== "compact" && name.scrollHeight > name.clientHeight + 1) fail("name", name.innerText);
      if (box(amount).right > rect.right + .5) fail("price outside", box(amount).right - rect.right);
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
  const totals = { cases: 0, grids: 0, skus: 0, rows: 0, cards: 0, worst: 0 };
  try {
    for (const lang of ["en","sw"]) for (const stress of [false,true]) {
      if (process.argv[3] && lang !== process.argv[3]) continue;
      const ctx = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
      const p = await ctx.newPage();
      await localOnly(p, engine);
      if (stress) await p.addInitScript(lines => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(lines)),
        products.map(p => ({sku:p.sku, quantity:99})));
      await p.goto(origin + "/dev/family-card?lang=" + lang + (stress ? "&stress=1" : "&stock=1"), { waitUntil:"domcontentloaded", timeout:90000 });
      await p.waitForFunction(() => document.querySelectorAll("[data-grid] [data-open] > button[aria-busy=false]").length === 144);
      await p.evaluate(() => document.fonts.ready);
      for (const width of widths) {
        if (process.argv[4] && width !== Number(process.argv[4])) continue;
        await p.setViewportSize({ width, height: width === 844 ? 390 : 910 });
        await p.waitForFunction(w => innerWidth === w, width);
        await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const columns = width < 600 ? { list:1, regular:2, compact:width < 360 ? 2 : 3 }
          : width < 1024 ? { list:2, regular:3, compact:4 } : { list:3, regular:4, compact:5 };
        const grids = [columns];
        if (width >= 600) grids.push({regular:width >= 1024 ? 3 : 2});
        for (const columns of grids) {
          const result = await p.evaluate(measure, {columns, stress});
          const {problems, stats, gaps, info} = result;
          for (const density of Object.keys(columns)) {
            const selector = "[data-grid=" + density + "] > [data-family]";
            const packs = await p.evaluate(checkPacks, { selector, families, stress });
            assert.equal(packs.families, 48);
            assert.equal(packs.skus, 95);
            if (Object.keys(packs.errors).length) problems[density] = packs.errors;
            info[density].push(packs.spare);
            totals.grids++;
            totals.skus += packs.skus;
          }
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
