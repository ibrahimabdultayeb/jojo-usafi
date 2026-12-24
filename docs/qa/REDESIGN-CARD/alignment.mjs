// Read-only development route. The high-price fixture is isolated in /dev/family-card.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

import sharp from "sharp";
import { db, origin, localOnly } from "./loopback.mjs";
const shelf = await fetch(origin + "/api/shelf?mode=search", { redirect: "error" });
const { products } = await shelf.json();
assert.equal(products.length, 95);
const families = Object.groupBy(products.map(({ familyId, sku, packSize, price }) =>
  ({ familyId, sku, packSize, price })), p => p.familyId || p.sku);
assert.equal(Object.keys(families).length, 48);
// Measure the actual local originals independently of the CSS and packFrame.
// Trimming white/transparent padding with the catalogue's threshold gives a
// conservative envelope: disjoint rectangles guarantee disjoint outlines.
const outlines = {};
for (const { sku, image } of products) {
  const url = new URL(image.src, origin);
  assert.ok([origin, db].includes(url.origin));
  if (db.endsWith(":3406")) {
    assert.equal(url.origin, db);
    assert.ok(url.pathname.startsWith("/storage/v1/object/public/product-media/" + sku + "/" + sku.toLowerCase() + "-primary-"));
    assert.match(url.pathname, /-primary-[0-9a-f]{8}\.webp$/);
  }
  const response = await fetch(url, { redirect: "error" });
  assert.ok(response.ok, "Photo unavailable: " + sku);
  const source = sharp(await response.arrayBuffer());
  const { width, height } = await source.metadata();
  const { info } = await source.flatten({ background: "white" })
    .trim({ background: "white", threshold: 8 }).raw().toBuffer({ resolveWithObject: true });
  assert.ok(info.width && info.height, sku);
  assert.deepEqual([width, height], [image.width, image.height], sku);
  outlines[sku] = {
    src: url.href, width, height,
    left: -info.trimOffsetLeft / width, top: -info.trimOffsetTop / height,
    w: info.width / width, h: info.height / height,
  };
}
assert.equal(Object.keys(outlines).length, 95);

const widths = [320, 359, 360, 375, 381, 382, 390, 430, 599, 600, 768, 820, 844, 1023, 1024, 1180, 1320, 1440, 1920, 3440];
if (process.argv[2]) assert.ok(["chromium", "webkit"].includes(process.argv[2]));
if (process.argv[3]) assert.ok(["en", "sw"].includes(process.argv[3]));
const tracksOnly = process.argv[4] === "--tracks";
if (process.argv[4] && !tracksOnly) assert.ok(widths.includes(Number(process.argv[4])));

// Between the full viewport runs, sweep every possible grid track. The photo
// CSS uses card container units, so identical track widths share a measurement.
// Include the two fractional grid rounding directions and 0–16px scrollbar space.
function trackWidths() {
  const tracks = { list: new Set(), regular: new Set(), compact: new Set() };
  for (let width = 320; width <= 1920; width++) {
    const phone = width < 600, laptop = width >= 1024;
    const counts = phone ? [1, 2] : laptop ? [3, 4, 5] : [2, 3, 4];
    for (const count of counts) {
      const density = count === 1 ? "list" : !phone && count === (laptop ? 5 : 4) ? "compact" : "regular";
      const occupied = (phone ? 32 : laptop ? 64 + 256 : 48) + (count - 1) * (phone ? 10 : 16);
      for (let gutter = 0; gutter <= 16; gutter++) {
        const units = (Math.min(width - gutter, 1320) - occupied) * 64 / count;
        tracks[density].add(Math.floor(units) / 64).add(Math.ceil(units) / 64);
      }
    }
  }
  return Object.fromEntries(Object.entries(tracks).map(([key, set]) => [key, [...set]]));
}

// Reuse the selected, decoded image elements. Absolute siblings have no
// layout effect on one another. This lets us test the cross product of all
// the outlines and tag shapes without millions of separate page resizes.
async function sweepTracks({ tracks, outlines, labels }) {
  const box = el => el.getBoundingClientRect();
  const originals = window.packSamples;
  if (originals.size !== 95) throw Error("Incomplete sweep");
  let checks = 0, maxOffset = 0, minClearance = Infinity, maxEdgeError = 0;
  for (const [density, widths] of Object.entries(tracks)) {
    const template = document.querySelector("[data-grid=" + density + "] > [data-family]");
    const card = template.cloneNode(false);
    card.style.cssText = "position:absolute;top:0;left:0;visibility:hidden;height:133px";
    const photo = template.firstElementChild.cloneNode(true);
    const [tag, frame] = photo.children;
    const notes = labels[density].map(([kind, text]) => {
      const note = tag.cloneNode(false);
      note.removeAttribute("id");
      note.dataset.note = kind;
      note.textContent = text;
      return note;
    });
    tag.replaceWith(...notes);
    frame.replaceChildren(...originals.values());
    card.append(photo);
    template.closest("section").append(card);
    try {
      await Promise.all([...originals.values()].map(img => img.decode()));
      await document.fonts.ready;
      for (const width of widths) {
        card.style.width = width + "px";
        const target = box(density === "list" ? photo : card);
        const bounds = notes.map(box);
        const clip = box(frame);
        // Compare each edge to the shared 90% fit, not a particular bottle's
        // rounded coordinates. WebKit snaps translations to half-pixels.
        const inset = clip.height * .05;
        for (const [sku, img] of originals) {
          const r = box(img), o = outlines[sku];
          const x = r.x + r.width * o.left, y = r.y + r.height * o.top;
          const right = x + r.width * o.w, bottom = y + r.height * o.h;
          const offset = Math.abs((x + right - target.left - target.right) / 2);
          maxOffset = Math.max(maxOffset, offset);
          const edgeError = Math.max(Math.abs(y - clip.top - inset), Math.abs(bottom - clip.bottom + inset));
          maxEdgeError = Math.max(maxEdgeError, edgeError);
          if (offset > 1 || !r.width || !r.height || x < clip.left || y < clip.top ||
              right > clip.right || bottom > clip.bottom ||
              edgeError > .5) {
            throw Error("Pack alignment " + JSON.stringify({ density, width, sku, offset, edgeError }));
          }
          for (const [i, t] of bounds.entries()) {
            checks++;
            if (!t.width) {
              if (notes[i].dataset.note !== "empty") throw Error("Missing stock tag");
              continue;
            }
            const gap = Math.max(x - t.right, t.left - right, y - t.bottom, t.top - bottom);
            minClearance = Math.min(minClearance, gap);
            if (gap <= 0) throw Error("Tag collision " + JSON.stringify({ density, width, sku, gap, tag: notes[i].textContent }));
          }
        }
      }
    } finally { card.remove(); }
  }
  return { checks, maxOffset, minClearance, maxEdgeError };
}

// Change packs once per pass, then resize the same rendered cards. Opening
// hundreds of modal menus per viewport is prohibitively slow on Windows WebKit.
async function advance({ families, pass }) {
  for (const card of document.querySelectorAll("[data-grid] > [data-family]")) {
    const packs = families[card.dataset.family];
    if (packs.length <= pass) continue;
    const index = packs.findIndex(p => p.sku === card.dataset.sku);
    const pack = packs[(index + 1) % packs.length];
    const chips = [...card.querySelectorAll("button[aria-pressed]")].filter(el => el.getBoundingClientRect().width);
    let choices = chips;
    if (!chips.length) {
      const picker = card.querySelector("[role=combobox]");
      picker.click();
      await Promise.resolve();
      const menu = document.getElementById(picker.getAttribute("aria-controls"));
      choices = [...menu.querySelectorAll("[role=option]")];
    }
    const choice = choices.find(el => el.querySelector("span").textContent === pack.packSize);
    if (!choice) throw Error("Missing choice " + pack.sku);
    choice.click();
    await Promise.resolve();
    if (card.dataset.sku !== pack.sku) throw Error("Selection failed " + pack.sku);
  }
}

// A clipped Range can already be ellipsized in WebKit. Measure a sibling with
// the same font and tracking but no width constraint or padding. Keep fractions.
function checkPacks({ selector, families, stress, pass, reference }) {
  const box = el => el.getBoundingClientRect();
  const cards = [...document.querySelectorAll(selector)];
  const skus = [];
  const positions = {};
  const errors = {};
  const spare = {};
  const fail = (reason, sku, details) => {
    const group = errors[reason] ??= { count: 0, sku, details };
    group.count++;
  };
  const probes = [];
  function fit(el, text, kind, sku) {
    const style = getComputedStyle(el);
    const available = box(el).width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
    const copy = el.cloneNode(false);
    copy.textContent = text;
    copy.style.cssText = "position:absolute;visibility:hidden;display:block;width:max-content;" +
      "min-width:0;max-width:none;overflow:visible;white-space:nowrap;border:0;padding:0;animation:none";
    probes.push({ el, copy, available, kind, sku, text });
  }

  for (const card of cards) {
    const q = s => card.querySelector(s);
    const packs = families[card.dataset.family];
    if (packs.length <= pass) continue;
    const pack = packs.find(p => p.sku === card.dataset.sku);
    if (!pack) throw Error("Unknown SKU " + card.dataset.sku);
    const trigger = q("[role=combobox]");
    const picker = trigger && box(trigger).width ? trigger : null;
    const chips = [...card.querySelectorAll("button[aria-pressed]")].filter(el => box(el).width);
    const single = q('[class*="single"]');
    const first = picker ?? chips[0] ?? single;
    const last = picker ?? chips.at(-1) ?? single;
    const bar = q("[data-open]");
    const price = q('[data-size="regular"]');
    const top = box(card).top;
    const tracks = [box(card).height, box(first).left, box(last).right, box(first).top - top,
      box(price).right, box(price).top - top, box(bar).top - top, box(bar).width, box(bar).height];
    positions[card.dataset.family] = tracks;
    const before = reference?.[card.dataset.family];
    if (before && tracks.some((v, i) => Math.abs(v - before[i]) > .5)) {
      fail("movement", pack.sku, [before, tracks]);
    }
    const { sku, packSize } = pack;
    skus.push(sku);
    const label = picker?.querySelector(".glide-select__label") ??
      chips.find(el => el.getAttribute("aria-pressed") === "true")?.firstElementChild ?? single;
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
  }
  // Batch DOM writes and reads so WebKit only lays out the probes once.
  for (const { el, copy } of probes) el.after(copy);
  for (const { copy, available, kind, sku, text } of probes) {
    const natural = box(copy).width;
    const room = available - natural;
    spare[kind] = Math.min(spare[kind] ?? Infinity, room);
    if (!natural || room < 0) fail(kind + " clipped", sku, { text, natural, available });
    else if (kind === "picker" && room < 3) fail("picker reserve", sku, { text, natural, available });
  }
  for (const { copy } of probes) copy.remove();
  return { errors, spare, skus, positions };
}

// A clamped element (or an ellipsized WebKit range) can report only its
// visible portion. Reflow a copy at the same fractional width, keeping the
// original wrapping rules, then measure each full line and the whole stack.
function checkNames(selector) {
  const box = el => el.getBoundingClientRect();
  const errors = [];
  const tests = [...document.querySelectorAll(selector)].map(card => {
    const name = card.querySelector("a[aria-label]");
    const bounds = box(name);
    const copy = name.cloneNode(true);
    copy.style.cssText = "position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;" +
      "margin:0;height:auto;max-height:none;overflow:visible;width:" + bounds.width + "px";
    const parts = [...name.children].map((part, i) => {
      const probe = copy.children[i];
      const style = getComputedStyle(part);
      const clamp = parseInt(style.webkitLineClamp, 10);
      const inline = style.display === "inline";
      const optional = card.dataset.density === "compact" && box(card).width < 140 &&
        part.matches("span:not([data-essential])");
      if (!part.textContent || (optional && style.display === "none")) return null;
      probe.style.cssText = "height:auto;max-height:none;overflow:visible;text-overflow:clip;-webkit-line-clamp:unset";
      if (clamp) probe.style.display = "block";
      return { part, probe, clamp, inline };
    }).filter(Boolean);
    return { card, name, bounds, copy, parts };
  });
  for (const { name, copy } of tests) name.after(copy);
  for (const { card, name, bounds, copy, parts } of tests) {
    const fail = (reason, text, needed, available) =>
      errors.push([card.dataset.sku, reason, text, needed, available]);
    const natural = box(copy);
    if (natural.height > bounds.height) fail("stack height", name.innerText, natural.height, bounds.height);
    for (const { part, probe, clamp, inline } of parts) {
      const visible = box(part);
      const range = document.createRange();
      range.selectNodeContents(probe);
      const lines = [...range.getClientRects()].filter(rect => rect.width);
      const text = part.textContent;
      if (!visible.width || !visible.height || !lines.length) fail("hidden", text);
      if (clamp && new Set(lines.map(r => r.top)).size > clamp) fail("line clamp", text, lines.length, clamp);
      if (box(probe).height > visible.height) fail("part height", text, box(probe).height, visible.height);
      for (const line of lines) {
        const available = inline ? bounds.width : visible.width;
        if (line.width > available || line.left < natural.left || line.right > natural.right) {
          fail("line width", text, line.width, available);
        }
      }
    }
  }
  for (const { copy } of tests) copy.remove();
  return errors;
}

// Capture the real translated tags before any size switches. Only the tag
// is exchanged in the DOM for the extra stock fixtures. Restore React's node
// before leaving the page evaluation. No catalogue or cart mutations.
function stockLabels(lang) {
  return Object.fromEntries([...document.querySelectorAll("[data-grid]")].map(grid => {
    const label = kind => grid.querySelector('[data-note="' + kind + '"]').textContent;
    const low = label("low");
    if (!/\d/.test(low) || !label("out")) throw Error("Stock fixtures unavailable");
    return [grid.dataset.grid, [
      ["empty", ""], ["out", label("out")],
      ...[2, 4, 99].map(n => ["low", low.replace(/\d+/, n)]),
      ["empty", lang === "sw" ? "Inayouzwa Zaidi" : "Best Seller"],
    ]];
  }));
}

function checkPhotos({ selector, count, outlines, labels, reference }) {
  const box = el => el.getBoundingClientRect();
  const errors = {};
  const positions = {};
  let maxOffset = 0, minClearance = Infinity, checked = 0;
  const cards = [...document.querySelectorAll(selector)].map(card => {
    const original = card.querySelector("[data-note]");
    const img = card.querySelector("img");
    const sku = card.dataset.sku;
    const source = outlines[sku];
    if (!img?.complete || img.naturalWidth !== source.width || img.naturalHeight !== source.height ||
        img.currentSrc !== source.src) throw Error("Wrong or missing photo " + sku);
    return { card, original, tag: original.cloneNode(false), img, sku, source };
  });
  try {
    for (const [i, state] of [null, ...labels].entries()) {
      if (state) {
        for (const { original, tag } of cards) {
          if (i === 1) original.replaceWith(tag);
          tag.dataset.note = state[0];
          tag.textContent = state[1];
        }
      }
      let row;
      for (const [index, { card, original, tag, img, sku, source }] of cards.entries()) {
        checked++;
        const note = state ? tag : original;
        const fail = (reason, details) => {
          const error = errors[reason] ??= { count: 0, sku, label: note.textContent, details };
          error.count++;
        };
        const rect = box(card);
        const photo = box(note.parentElement);
        const frame = box(img.parentElement);
        const area = card.dataset.density === "list" ? photo : rect;
        const r = box(img);
        const left = r.x + r.width * source.left, top = r.y + r.height * source.top;
        const right = left + r.width * source.w, bottom = top + r.height * source.h;
        const centre = (left + right) / 2;
        const offset = Math.abs(centre - (area.left + area.right) / 2);
        maxOffset = Math.max(maxOffset, offset);
        if (offset > 1) fail("pack off centre", offset);
        if (!r.width || !r.height || left < frame.left || right > frame.right ||
            top < frame.top || bottom > frame.bottom || left < photo.left || right > photo.right ||
            top < photo.top || bottom > photo.bottom) fail("pack clipped", [left, top, right, bottom]);
        const t = box(note);
        const optional = note.dataset.note === "empty" && card.dataset.density === "compact" && rect.width < 140;
        if (note.textContent && !t.width && !optional) fail("tag hidden");
        if (t.width) {
          const clearance = Math.max(left - t.right, t.left - right, top - t.bottom, t.top - bottom);
          minClearance = Math.min(minClearance, clearance);
          if (clearance <= 0) fail("tag touches pack", { clearance, left, top, tagRight: t.right, tagBottom: t.bottom });
          if (t.left < photo.left || t.right > photo.right || t.top < photo.top || t.bottom > photo.bottom ||
              note.scrollWidth > note.clientWidth + 1) fail("tag clipped");
        }
        if (innerWidth === 390 && count === 2 && rect.height > 235) fail("card too tall", rect.height);
        const tracks = [rect.height, centre - rect.x, top - rect.y, bottom - rect.y];
        const key = card.dataset.family;
        const before = positions[key] ?? reference?.[key];
        if (before && tracks.some((v, j) => Math.abs(v - before[j]) > .5)) fail("pack moved", [before, tracks]);
        positions[key] ??= tracks;
        const line = [rect.height, top, bottom];
        if (index % count === 0) row = line;
        if (line.some((v, j) => Math.abs(v - row[j]) > .5)) fail("pack row", [row, line]);
      }
    }
  } finally {
    for (const { original, tag } of cards) if (tag.isConnected) tag.replaceWith(original);
  }
  return { errors, positions, maxOffset, minClearance, checked };
}

async function measure({ columns, stress }) {
  const box = el => el.getBoundingClientRect();
  const root = document.querySelector("main");
  const problems = {};
  const stats = {};
  let rows = 0, cards = 0, worst = 0;
  const gaps = {};
  const info = {};
  // A zero-height inline box sits on the text baseline.
  const marker = () => {
    const i = document.createElement("i");
    i.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    return i;
  };
  root.style.transition = "none";
  root.style.width = innerWidth >= 1024 ? "calc(min(100%,1320px) - 256px)" : "100%";
  root.style.maxWidth = "none";
  for (const [density, count] of Object.entries(columns)) {
    const grid = document.querySelector("[data-grid=" + density + "]");
    grid.style.transition = "none";
    grid.style.gridTemplateColumns = "repeat(" + count + ",minmax(0,1fr))";
    grid.style.gap = innerWidth < 600 ? "10px" : "16px";
    await document.fonts.ready;
    const nodes = [...grid.children];
    if (nodes.length !== 48 || new Set(nodes.map(n => n.dataset.family)).size !== 48) throw Error("Incomplete grid");
    // Insert all baseline probes before reading them. One reflow per card
    // made a full two-browser sweep particularly slow in Windows WebKit.
    const probes = nodes.map(card => {
      const amount = card.querySelector('[data-size="regular"]');
      const multi = [...card.querySelectorAll("[role=combobox], [aria-pressed]")].filter(el => el.offsetWidth);
      const size = multi[0]?.querySelector(".glide-select__label, [aria-pressed] > span") ?? card.querySelector('[class*="single"]');
      return { amount, multi, size, sizeBase: marker(), priceBase: marker() };
    });
    for (const { amount, size, priceBase, sizeBase } of probes) {
      size.appendChild(sizeBase);
      amount.lastElementChild.appendChild(priceBase);
    }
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
      const { amount, multi, size, priceBase, sizeBase } = probes[index];
      const pill = q("[data-open]");
      const plus = pill.lastElementChild;
      const minus = pill.querySelector("button");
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
      if (box(tag).width && tag.scrollWidth > tag.clientWidth + 1) fail("tag text", tag.textContent);
      if (density !== "list" && (box(name).top < box(photo).bottom ||
          box(name).bottom > box(name.nextElementSibling).top)) fail("name outside its row", name.innerText);
      if (density === "compact" && rect.width < 140 && rect.height > 180) fail("compact height", rect.height);
      if (box(amount).right > rect.right + .5) fail("price outside", box(amount).right - rect.right);
      const last = multi.at(-1) ?? size;
      if (box(last).right > box(amount).left + .5) fail("size and price overlap");
      if (box(pill).width + .5 < box(name).width) fail("bar width");
      if (stress && (!amount.textContent.includes("888,888") || pill.dataset.open !== "true" ||
          !pill.querySelector('span[aria-hidden=true]')?.textContent.includes("99"))) fail("fixture");
      if (!stress && tag.dataset.note === "out" && !plus.disabled) fail("sold out");
      const sizeY = box(sizeBase).top, amountY = box(priceBase).top;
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
    for (const { sizeBase, priceBase } of probes) {
      sizeBase.remove();
      priceBase.remove();
    }
    info[density] = [count, Math.round(box(nodes[0]).width), ...heights];
  }
  return { problems, info, stats, cards, rows, worst, gaps };
}

for (const engine of [chromium, webkit]) {
  if (process.argv[2] && process.argv[2] !== engine.name()) continue;
  const browser = await engine.launch();
  const totals = { cases: 0, grids: 0, skus: 0, rows: 0, cards: 0, worst: 0,
    photoChecks: 0, maxOffset: 0, minClearance: Infinity };
  try {
    for (const lang of ["en","sw"]) for (const stress of [false,true]) {
      if (process.argv[3] && lang !== process.argv[3]) continue;
      if (tracksOnly && stress) continue;
      const ctx = await browser.newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
      const p = await ctx.newPage();
      await localOnly(p, engine);
      if (stress) await p.addInitScript(lines => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(lines)),
        products.map(p => ({sku:p.sku, quantity:99})));
      await p.goto(origin + "/dev/family-card?lang=" + lang + (stress ? "&stress=1" : "&stock=1"), { waitUntil:"domcontentloaded", timeout:90000 });
      await p.waitForFunction(() => document.querySelectorAll("[data-grid] [data-open] > button[aria-busy=false]").length === 144);
      await p.evaluate(() => document.fonts.ready);
      const labels = stress ? null : await p.evaluate(stockLabels, lang);
      const runs = new Map();
      const passes = Math.max(...Object.values(families).map(packs => packs.length));
      for (let pass = 0; pass < passes; pass++) {
        if (pass) {
          // Use wide cards for the changes so paired sizes have direct buttons.
          await p.setViewportSize({ width: 1920, height: 910 });
          await p.evaluate(() => {
            for (const grid of document.querySelectorAll("[data-grid]")) {
              grid.style.gridTemplateColumns = "repeat(3, minmax(0, 1fr))";
            }
          });
          await p.evaluate(advance, { families, pass });
        }
        await p.evaluate(async () => {
          const images = [...document.querySelectorAll("[data-grid] img")];
          if (images.length !== 144) throw Error("Missing pack images");
          for (const img of images) img.loading = "eager";
          await Promise.all(images.map(img => img.decode()));
        });
        if (!stress && (tracksOnly || !process.argv[4])) {
          await p.evaluate(() => {
            window.packSamples ??= new Map();
            for (const card of document.querySelectorAll("[data-grid=regular] > [data-family]")) {
              window.packSamples.set(card.dataset.sku, card.querySelector("img").cloneNode(false));
            }
          });
        }
        if (tracksOnly) continue;
        for (const width of widths) {
          if (process.argv[4] && width !== Number(process.argv[4])) continue;
          await p.setViewportSize({ width, height: width === 844 ? 390 : 910 });
          await p.waitForFunction(w => innerWidth === w, width);
          await p.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
          const columns = width < 600 ? { list:1, regular:2 }
            : width < 1024 ? { list:2, regular:3, compact:4 } : { list:3, regular:4, compact:5 };
          const grids = [columns];
          if (width >= 600) grids.push({regular:width >= 1024 ? 3 : 2});
          for (const columns of grids) {
            const result = await p.evaluate(measure, {columns, stress});
            const {problems, stats, gaps, info} = result;
            for (const density of Object.keys(columns)) {
              const selector = "[data-grid=" + density + "] > [data-family]";
              const names = await p.evaluate(checkNames, selector);
              if (names.length) problems[density + " names"] = names;
              const key = [width, density, columns[density]].join("/");
              if (!runs.has(key)) runs.set(key, { skus: new Set() });
              const run = runs.get(key);
              const packs = await p.evaluate(checkPacks, { selector, families, stress, pass, reference: run.positions });
              const photos = await p.evaluate(checkPhotos, {
                selector, count: columns[density], outlines, labels: labels?.[density] ?? [], reference: run.photos,
              });
              if (Object.keys(photos.errors).length) problems[density + " photos"] = photos.errors;
              run.photos ??= photos.positions;
              totals.maxOffset = Math.max(totals.maxOffset, photos.maxOffset);
              totals.minClearance = Math.min(totals.minClearance, photos.minClearance);
              totals.photoChecks += photos.checked;
              run.positions ??= packs.positions;
              for (const sku of packs.skus) run.skus.add(sku);
              if (Object.keys(packs.errors).length) problems[density] = packs.errors;
              info[density].push(packs.spare);
            }
            const ok = Object.keys(problems).length === 0;
            console.log(ok ? "PASS" : "FAIL", lang, stress, pass, width, JSON.stringify({info,stats,gaps,problems}));
            if (!ok) process.exitCode = 1;
            if (!stress && !pass) assert.ok(stats.low && stats.out);
            totals.cards += result.cards;
            totals.rows += result.rows;
            totals.cases++;
            totals.worst = Math.max(totals.worst, result.worst);
          }
        }
      }
      if (!stress && (tracksOnly || !process.argv[4])) {
        const tracks = trackWidths();
        const sweep = await p.evaluate(sweepTracks, { tracks, outlines, labels });
        const sizes = Object.values(tracks).reduce((n, a) => n + a.length, 0);
        assert.equal(sweep.checks, sizes * 95 * labels.regular.length);
        console.log(engine.name(), lang, "320–1920", sizes, "track widths", sweep);
      }
      for (const [key, run] of runs) {
        assert.equal(run.skus.size, 95, key);
        assert.deepEqual(run.skus, new Set(Object.keys(outlines)), key);
        totals.grids++;
        totals.skus += run.skus.size;
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  if (!tracksOnly) console.log(engine.name(), totals);
}
