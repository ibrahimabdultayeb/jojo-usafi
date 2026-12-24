// Production build on loopback only. Run each engine separately. Screenshot sessions are opt-in.
import sharp from "sharp";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3406", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const engine = process.argv[2] || "chromium";
const doc = "docs/qa/OWNER-DEC24-MOTION/";
const wait = ms => new Promise(r => setTimeout(r, ms));
const policy = (await fetch(origin, { redirect: "error" })).headers.get("content-security-policy");
assert(policy?.includes(db));
const browser = await ({ chromium, webkit })[engine].launch();

async function visit(width, lang = "en", touch = false, missing = false, reduce = false) {
  const p = await browser.newPage({ viewport: { width, height: width < 1000 ? 920 : 1080 }, hasTouch: touch, isMobile: touch, serviceWorkers: "block", reducedMotion: reduce ? "reduce" : "no-preference" });
  p.setDefaultTimeout(9000);
  p.on("pageerror", err => { console.error("PAGEERROR", err.message); process.exitCode = 1 });
  await p.route("**/*", async route => {
    if (![origin, db].includes(new URL(route.request().url()).origin)) return route.abort();
    if (engine === "webkit" && route.request().resourceType() === "document") {
      // Only in this loopback test, allow WebKit to load the local HTTP assets.
      const response = await route.fetch({ maxRedirects: 0 }), headers = response.headers();
      if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace(/upgrade-insecure-requests;?/g, "");
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await p.addInitScript(lang => { localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1") }, lang);
  const res = await p.goto(origin + (lang === "sw" ? "/sw" : "") + (missing ? "/motion-missing-dec24" : ""), { timeout: 35000 });
  if (!missing) assert.equal(res.status(), 200);
  await p.evaluate(() => document.fonts.ready);
  await wait(850);
  return p;
}

const sel = "[data-category-tile]";

async function grid(p, where, touch = false) {
  const press = async q => touch ? q.tap() : q.click();
  if (where === "menu") await press(p.locator('[data-qa-anchor=menu]:visible').first());
  if (where === "search") {
    const input = p.locator("form[data-qa-anchor=search] input:visible").first();
    await press(await input.count() ? input : p.locator('header [data-qa-anchor=search-toggle]:visible').first());
  }
  const scope = { home: "#categories", menu: "dialog[open]", search: "form[data-qa-anchor=search]", missing: ".recovery-tiles" }[where];
  const tiles = p.locator(scope + " " + sel + ":visible");
  await tiles.first().waitFor();
  if (where === "home" || where === "missing") await tiles.first().evaluate(t => t.parentElement.parentElement.scrollIntoView({ block: "center", behavior: "instant" }));
  await wait(850);
  return tiles;
}

const cue = ".showroom-stand-cue";
const widths = [1024, 1025, 1031, 1032, 1033, 1060, 1100, 1152, 1198, 1199, 1200, 1201, 1207, 1208, 1209, 1220, 1240, 1260, 1279, 1280, 1281, 1300, 1328, 1366, 1440, 1536, 1600, 1679, 1680, 1681, 1920, 2048, 2560, 2679, 2680, 2681, 3000, 3440];

async function hero(lang) {
  const p = await visit(1440, lang);
  let clearance = Infinity, frames = 0;
  const labels = p.locator(cue);
  assert.equal(await labels.count(), 3);
  for (const width of widths) {
    await p.setViewportSize({ width, height: 1080 });
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    if (await p.evaluate(() => matchMedia("(width < 1024px)").matches)) {
      assert.equal(await p.locator(cue + ":visible").count(), 0);
      console.log("tablet layout", width);
      continue;
    }
    const { gap, errors } = await labels.evaluateAll((els, lang) => {
      const rect = e => e.getBoundingClientRect(), copy = rect(document.querySelector(".showroom-hero-copy"));
      const errors = [], root = document.documentElement, hit = (a, b) => a.left < b.right && a.top < b.bottom && a.right > b.left && a.bottom > b.top;
      const obstacles = [...document.querySelectorAll(".showroom-hero-copy :is(h1,p,a,button),.showroom-stand-product img")].map(rect);
      let gap = Infinity;
      for (const el of els) {
        const b = rect(el), icon = rect(el.querySelector("svg")), link = el.closest("a");
        gap = Math.min(gap, b.left - copy.right);
        if (!b.width || b.left < 0 || b.right > root.clientWidth || b.top < 0 || b.bottom > innerHeight ||
          hit(b, copy) || obstacles.some(r => hit(b, r)) || !link.contains(document.elementFromPoint(icon.x + 9, icon.y + 9)) ||
          el.innerText.trim() !== (lang === "en" ? "View Product" : "Tazama Bidhaa"))
          errors.push([link.className, el.innerText, b.x, b.right, b.y, copy.right, root.clientWidth]);
      }
      return { gap, errors };
    }, lang);
    assert.deepEqual(errors, [], engine + " " + width + " " + lang + " " + JSON.stringify(errors));
    clearance = Math.min(clearance, gap);
    if (![engine === 'webkit' ? 1032 : 1024, 1440, 1920].includes(width)) continue;
    for (const label of await labels.all()) {
      const product = label.locator("..");
      for (const mode of ["mouse", "keyboard"]) {
        await label.evaluate(el => {
          const icon = el.querySelector("svg"), text = el.firstElementChild;
          window.positions = [];
          const sample = () => {
            const b = icon.getBoundingClientRect(), s = getComputedStyle(el);
            window.positions.push([b.x, b.y, el.getBoundingClientRect().right, Number(getComputedStyle(text).opacity), s.clipPath]);
            window.frame = requestAnimationFrame(sample);
          };
          sample();
        });
        if (mode === "mouse") {
          const b = await label.locator("svg").boundingBox();
          await p.mouse.move(b.x + 9, b.y + 9);
        } else {
          await p.keyboard.press("ArrowRight");
          await product.evaluate(e => e.focus({ preventScroll: true }));
          assert(await product.evaluate(e => e.matches(":focus-visible")));
        }
        await wait(440);
        if (mode === "mouse") await p.mouse.move(2, 90);
        else await product.evaluate(e => e.blur());
        await wait(440);
        const data = await p.evaluate(() => { cancelAnimationFrame(window.frame); return window.positions });
        const phase = data.map(d => d[3]), peak = phase.indexOf(1);
        assert(peak > 0 && phase[0] === 0 && phase.at(-1) === 0, JSON.stringify([width, lang, mode, data[0], data[peak], data.at(-1)]));
        assert(phase.slice(0, peak).some(n => n > 0 && n < 1) && phase.slice(peak).some(n => n > 0 && n < 1));
        assert(data.some(d => d[4] !== data[0][4]));
        for (const [i, d] of data.entries()) {
          assert.deepEqual(d.slice(0, 3), data[0].slice(0, 3), "arrow or cap moved");
          if (i) assert(i <= peak ? d[3] >= phase[i - 1] : d[3] <= phase[i - 1], "reversal");
        }
        frames += data.length;
      }
    }
    console.log("hero", width, lang, frames);
  }
  for (const width of [340, 390, 430, 768, 1023]) {
    await p.setViewportSize({ width, height: 920 });
    assert.equal(await p.locator(cue + ":visible").count(), 0);
  }
  await p.close();
  console.log("hero summary", engine, lang, widths.length, "widths, min gap", clearance, "frames", frames);
}

async function heroes() {
  for (const lang of ["en", "sw"]) await hero(lang);
  for (const width of [390, 768, 1024, 1180]) {
    const p = await visit(width, "en", true);
    assert.equal(await p.locator(cue + ":visible").count(), 0, engine + " touch " + width);
    await p.close();
  }
  console.log("touch hidden");
}

// Sample the entire document, including inactive grids under a panel.

async function observe(p, tiles) {
  await tiles.evaluateAll(list => {
    const stats = window.stats = { frames: 0, max: 0, playing: 0, active: 0, starts: [], ends: [], bad: [], travel: 0 };
    const all = () => Array.from(document.querySelectorAll("[data-category-tile]"));
    for (const ev of ["animationstart", "animationend"]) {
      document.addEventListener(ev, e => {
        const t = e.target.closest("[data-category-tile]");
        if (t && e.target.closest("[data-arrow-swap]")) stats[ev === "animationstart" ? "starts" : "ends"].push(list.indexOf(t));
      });
    }
    const sample = () => {
      let moving = 0, playing = 0, active = 0;
      for (const t of all()) {
        const a = t.querySelector("[data-arrow-swap]"), svg = a.querySelector("svg");
        const x = new DOMMatrix(getComputedStyle(svg).transform).m41;
        if (x > 0) stats.travel++;
        if (x !== 0 || t.getAnimations({ subtree: true }).some(anim => anim.pending || anim.playState === "running")) moving++;
        if (a.hasAttribute("data-playing")) playing++;
        if (t.hasAttribute("data-category-active")) active++;
      }
      stats.frames++;
      if (moving > 1 || playing > 1 || active > 1) stats.bad.push([stats.frames, moving, playing, active]);
      stats.max = Math.max(stats.max, moving);
      stats.playing = Math.max(stats.playing, playing);
      stats.active = Math.max(stats.active, active);
      window.sample = requestAnimationFrame(sample);
    };
    sample();
  });
}
const readStats = p => p.evaluate(() => window.stats);

async function exercise(p, where, width, reduced = false) {
  const tiles = await grid(p, where);
  const points = await tiles.evaluateAll(ts => ts.map(t => {
    const { x, y, width: w, height: h } = t.getBoundingClientRect();
    if (!t.contains(document.elementFromPoint(x + w / 2, y + h / 2))) throw Error("inaccessible card at " + [x, y]);
    return [x + w / 2, y + h / 2, w, h];
  }));
  const count = points.length;
  assert.equal(count, where === "missing" ? 5 : 6);
  const move = (i, dx = 0, dy = 0) => p.mouse.move(points[i][0] + dx * points[i][2], points[i][1] + dy * points[i][3]);
  const empty = () => move(0, .5 + 3 / points[0][2]);
  await empty();
  await wait(180);
  await observe(p, tiles);
  const expected = [];
  const check = async (note) => {
    const stats = await readStats(p);
    assert.deepEqual(stats.bad, [], note + " concurrent tiles");
    assert.deepEqual(stats.starts, reduced ? [] : expected, note + " starts " + JSON.stringify(stats));
  };
  // Approach the lower corner slowly. Keep moving, then dwell far from the glyph.
  for (const fraction of [.46, .41, .37, .33]) {
    await move(0, fraction, .3);
    await wait(24);
  }
  expected.push(0);
  await wait(235);
  await check("far corner");
  await move(0, -.35, -.3);
  await wait(580);
  await move(0);
  await wait(200);
  assert.deepEqual((await readStats(p)).ends, reduced ? [] : [0]);
  await empty();
  await wait(150);
  await check("idle / leave");
  const order = points.map((_, i) => i);
  // Rows both ways, then diagonal cuts in both directions on multi-row grids.
  const diagonal = count === 6 ? [1, 2, 5, 0, 3, 4] : [0, 3, 1, 4, 2];
  const paths = [order, order.toReversed(), diagonal, diagonal.toReversed()];
  for (const path of paths) {
    for (const i of path) await move(i);
    expected.push(path.at(-1));
    await wait(185);
    await check("sweep " + path);
    await empty();
    await wait(125);
    assert.equal(await tiles.locator("[data-playing]").count(), 0, "exit into gutter");
  }
  for (const i of [0, 1, 0]) {
    await move(i);
    expected.push(i);
    await wait(160);
    await check("transfer / re-entry " + i);
  }
  await empty();
  await wait(130);
  await p.keyboard.press("ArrowRight");
  for (const i of [0, 1]) {
    await tiles.nth(i).evaluate(e => e.focus({ preventScroll: true }));
    assert(await tiles.nth(i).evaluate(e => e.matches(":focus-visible")), "keyboard focus");
    expected.push(i);
    await wait(150);
    await check("keyboard " + i);
  }
  await wait(630);
  await check("rest");
  const s = await readStats(p);
  assert.equal(s.max, reduced ? 0 : 1);
  assert.equal(s.playing, s.max);
  assert.equal(s.active, s.max);
  assert.equal(s.travel > 0, !reduced);
  assert.equal(await tiles.locator("[data-playing]").count(), 0);
  console.log(engine, width, where, reduced ? "reduced" : "mouse", s.frames, s.max, s.starts.length, s.travel);
}

async function mice() {
  for (const width of [340, 1024, 1440, 1920, 768]) {
    for (const where of ["missing", "home", "search", "menu"]) {
      if (width >= 1024 && where !== "missing" && !(width === 1024 && engine === "webkit")) continue;
      const p = await visit(width, width === 1440 || width === 768 ? "sw" : "en", false, where === "missing");
      try { await exercise(p, where, width) }
      catch (e) { console.error(engine, width, where, e.message.slice(0, 580)); process.exitCode = 1 }
      finally { await p.close() }
    }
  }
  const p = await visit(340, "sw", false, false, true);
  await exercise(p, "home", 340, true);
  await p.close();
}

async function tap(where, reduced = false) {
  const p = await visit(390, "en", true, where === "missing", reduced);
  const tiles = await grid(p, where, true);
  const target = tiles.first(), href = await target.evaluate(t => t.href);
  const events = [];
  await p.exposeFunction("note", event => events.push(event));
  await observe(p, tiles);
  await target.evaluate(t => {
    t.addEventListener("click", ev => window.note(["click", !!t.querySelector("[data-playing]"), ev.defaultPrevented]));
    t.addEventListener("animationstart", ev => {
      if (ev.target.closest("[data-arrow-swap]")) window.note(["start"]);
    });
  });
  await target.tap();
  await p.waitForURL(href, { waitUntil: "commit" });
  await wait(350);

  assert.deepEqual(events[0], ["click", !reduced, false]);
  assert.equal(events.length, reduced ? 1 : 2, "tap pass count on " + where);
  if (!reduced) assert.deepEqual(events[1], ["start"]);
  assert.equal(await p.locator("form[data-qa-anchor=search][data-open]").count(), 0);
  const stats = await readStats(p);
  assert.deepEqual(stats.bad, []);
  assert.equal(stats.starts.length, reduced ? 0 : 1);
  assert.equal(stats.max, reduced ? 0 : 1);
  console.log(engine, 390, where, reduced ? "reduced tap" : "tap", stats.frames, stats.max, stats.starts.length, stats.travel);
  await p.close();
}

async function nearby() {
  const p = await visit(1440);
  await p.locator("#shop-by-need").evaluate(e => e.scrollIntoView({ behavior: "instant" }));
  await wait(600);
  const a = p.locator(".need-slide[aria-hidden=false] .need-cta [data-arrow-swap]").first();
  const b = await a.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  await p.mouse.move(x - 45, y);
  await wait(185);
  assert.equal(await a.getAttribute("data-playing"), null);
  await p.mouse.move(x, y);
  await wait(220);
  assert.equal(await a.getAttribute("data-playing"), "");
  assert(await a.evaluate(e => {
    const m = new DOMMatrix(getComputedStyle(e.querySelector("svg")).transform);
    return m.m41 > 0 && m.m42 === 0;
  }));
  await wait(600);
  assert.equal(await a.getAttribute("data-playing"), null);
  console.log(engine, "nearby link OK");
  await p.close();
}

async function taps() {
  for (const where of ["home", "search", "menu", "missing", "reduced"]) {
    try { await tap(where === "reduced" ? "search" : where, where === "reduced") }
    catch (e) { console.error(where, e.message.slice(0, 420)); process.exitCode = 1 }
  }
  await nearby();
}

async function keyboard() {
  const p = await visit(1440, "sw", false, false, true);
  const first = p.locator(".showroom-stand-softi");
  const cue = first.locator(".showroom-stand-cue");
  const b = await cue.locator("svg").boundingBox();
  await p.mouse.move(b.x + 9, b.y + 9);
  await wait(120);
  assert.deepEqual(await cue.locator("svg").boundingBox(), b);
  assert.equal(await cue.evaluate(t => getComputedStyle(t.firstElementChild).opacity), "1");
  assert.equal(await cue.evaluate(t => t.getAnimations({ subtree: true }).length), 0);
  await p.close();
  const q = await visit(340);
  const cards = await grid(q, "search");
  await observe(q, cards);
  await q.locator(".nav-search-surface input").focus();
  for (let i = 0; i < 30; i++) {
    await q.keyboard.press("ArrowDown");
    if (await cards.first().evaluate(t => t === document.activeElement)) break;
  }
  assert(await cards.first().evaluate(t => t === document.activeElement));
  await wait(135);
  await q.keyboard.press("ArrowDown");
  await wait(175);
  console.log(engine, "search ArrowDown", await readStats(q));
  assert(await cards.nth(1).evaluate(t => t === document.activeElement));
  const s = await readStats(q);
  assert.deepEqual(s.starts, [0, 1]);
  assert.equal(s.max, 1);
  await q.close();
}

// Pause only in these separate screenshot sessions. The live tests sample every frame.

async function freeze(el, kind) {
  return el.evaluateHandle(async (node, kind) => {
    for (let i = 0; i < 40; i++) {
      const runs = node.getAnimations({ subtree: true });
      if (runs.some(a => kind === "hero" ? a.transitionProperty === "clip-path" : a.animationName)) {
        runs.forEach(a => a.pause());
        await Promise.all(runs.map(a => a.ready));
        return runs;
      }
      await new Promise(r => requestAnimationFrame(r));
    }
    throw Error("No running " + kind);
  }, kind);
}

async function seek(anims, ms) {
  await anims.evaluate(async (runs, t) => {
    runs.forEach(a => a.currentTime = t);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }, ms);
}

function sheet(width, height) {
  const layers = [];
  function label(title, left, top, size = 16, color = "#11355a") {
    const svg = '<svg width="' + (width - left) + '" height="30" xmlns="http://www.w3.org/2000/svg"><text x="0" y="' + size + '" font-size="' + size + '" font-family="Arial, sans-serif" font-weight="bold" fill="' + color + '">' + title + '</text></svg>';
    layers.push({ input: Buffer.from(svg), top, left });
  }
  function add(input, left, top) { layers.push({ input, left, top }) }
  async function save(name) {
    await sharp({ create: { width, height, channels: 3, background: "#f2f6fb" } }).composite(layers).png().toFile(doc + engine + "-" + name + ".png");
    console.log("saved", engine, name);
  }
  return { label, add, save };
}

async function heroStrip() {
  const sh = sheet(1528, 808);
  sh.label("Hero   /   " + engine + "   /   1440 px", 22, 15, 23);
  sh.label("Open left", 22, 55);
  sh.label("Close", 900, 55);
  const ticks = [0, 85, 170, 255, 340, 255, 170, 85, 0];
  ticks.forEach((t, i) => sh.label((i <= 4 ? t : 340 - t) + " ms", 167 + i * 151, 82, 14, "#33658c"));
  let row = 0;
  for (const lang of ["en", "sw"]) {
    const p = await visit(1440, lang);
    for (const name of ["Softi", "Multix", "Ozone"]) {
      const label = p.locator(".showroom-stand-" + name.toLowerCase() + " .showroom-stand-cue");
      const b = await label.boundingBox();
      const clip = { x: Math.round(b.x + b.width) - 139, y: Math.round(b.y) - 8, width: 145, height: 103 };
      const top = 111 + row++ * 114;
      sh.label(name, 22, top + 19, 19);
      sh.label(lang.toUpperCase(), 22, top + 48, 15, "#33658c");
      await p.mouse.move(b.x + b.width - 18, b.y + 18);
      const open = await freeze(label, "hero");
      for (let i = 0; i < 4; i++) {
        await seek(open, ticks[i]);
        sh.add(await p.screenshot({ clip }), 150 + i * 151, top);
      }
      await open.evaluate(list => list.forEach(a => a.finish()));
      await wait(90);
      sh.add(await p.screenshot({ clip }), 150 + 4 * 151, top);
      await p.mouse.move(1, 95);
      const close = await freeze(label, "hero");
      for (let i = 5; i < 9; i++) {
        await seek(close, 340 - ticks[i]);
        sh.add(await p.screenshot({ clip }), 150 + i * 151, top);
      }
      await close.evaluate(list => list.forEach(a => a.finish()));
    }
    await p.close();
  }
  await sh.save("hero");
}

async function cardStrip() {
  const p = await visit(340);
  const cards = await grid(p, "home"), a = cards.first(), b = cards.nth(1);
  const box = await a.boundingBox(), box2 = await b.boundingBox();
  const clip = { x: Math.floor(box.x) - 2, y: Math.floor(box.y) - 3, width: Math.ceil(box2.x + box2.width - box.x) + 4, height: Math.ceil(box.height) + 6 };
  const sh = sheet(1606, 681);
  sh.label("Home categories   /   " + engine + "   /   340 px mouse", 22, 15, 23);
  sh.label("One pass on the left card", 22, 63, 18);
  sh.label("Switch to the right card during a fresh pass on the left", 22, 372, 18);
  const times = [0, 155, 230, 310, 620];
  async function capture(tile, top) {
    const box = await tile.boundingBox();
    await p.mouse.move(box.x + box.width * .77, box.y + box.height * .72);
    const anims = await freeze(tile, "card");
    const icon = await tile.locator("[data-arrow-swap]").boundingBox();
    for (const [i, t] of times.entries()) {
      const left = 22 + 313 * i;
      sh.label(t + " ms", left, top, 15, "#33658c");
      await seek(anims, t);
      const img = await p.screenshot({ clip });
      sh.add(img, left, top + 28);
      const crop = { left: Math.round(icon.x - clip.x) - 4, top: Math.round(icon.y - clip.y) - 4, width: 28, height: 28 };
      sh.add(await sharp(img).extract(crop).resize(92).png().toBuffer(), left + 106, top + 174);
    }
    await anims.evaluate(list => list.forEach(a => a.finish()));
  }
  await capture(a, 92);
  await p.mouse.move(1, 90);
  await wait(160);
  await p.mouse.move(box.x + box.width * .75, box.y + box.height * .55);
  const anims = await freeze(a, "card");
  await seek(anims, 230);
  await capture(b, 400);
  await p.close();
  await sh.save("cards");
}

const suite = process.argv[3] || "all";
assert(["all", "hero", "cards", "touch", "keyboard", "strips"].includes(suite));
try {
  if (suite === "all" || suite === "hero") await heroes();
  if (suite === "all" || suite === "cards") await mice();
  if (suite === "all" || suite === "touch") await taps();
  if (suite === "all" || suite === "keyboard") await keyboard();
  if (suite === "strips") {
    await heroStrip();
    await cardStrip();
  }
  if (!process.exitCode) console.log("PASS", engine, suite);
} finally { await browser.close() }
