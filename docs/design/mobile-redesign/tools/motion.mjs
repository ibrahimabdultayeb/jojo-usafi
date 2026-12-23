/**
 * Motion checks for the mockup: a still image does not prove motion, so this freezes each
 * animation at set moments, lays the frames side by side, and asserts the behaviour rules.
 *
 *   node docs/design/mobile-redesign/tools/motion.mjs [outDir] [--only=arrow,drawer,paging,qty]
 *
 * arrow  - ArrowSwap on the category tiles: once, forward only, 620ms; not from the tile body,
 *          not on leave, not under a still pointer while scrolling, no restart mid-play; touch tap.
 * drawer - menu and cart side drawers: layered colour panels, panel, stagger (opening and closing).
 * paging - shop range roll, cards cross-sliding, the page pill gliding, and the grid reflow.
 * qty    - the card's quantity bar morphing in place, open and closed (CardStepper's timing), 360/390/820/1440.
 * gsel   - Glide Select (products per page): corner opening, gliding highlight, closing, placement.
 * audit  - brain/ANIMATIONS.md, everything else: Rubber Segment, product page size and add to cart,
 *          filter sheet, folds, search, cart lines, loaders, logo loop, PC hero button, PC Shop By Need.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.resolve(here, "../index.html")).href + "?app";
const args = process.argv.slice(2);
const out = args.find(a => !a.startsWith("--")) || path.join(os.tmpdir(), "jojo-motion");
const only = (args.find(a => a.startsWith("--only=")) || "").slice(7).split(",").filter(Boolean);
const want = k => !only.length || only.includes(k);
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, detail = "") => results.push([pass ? "PASS" : "FAIL", name, detail]);
const browser = await chromium.launch();

/* Lays PNG frames side by side with their labels, as one image. */
async function strip(frames, file, title, width = 0) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
  const cells = frames.map(f => `<figure><img src="data:image/png;base64,${f.buf.toString("base64")}"${width ? ` style="width:${width}px"` : ""}><figcaption>${f.label}</figcaption></figure>`).join("");
  await page.setContent(`<style>body{display:inline-block;margin:0;padding:12px;font:13px system-ui;background:#e9edf3;color:#0f1b33}h1{font-size:14px;margin:0 0 8px}div{display:flex;gap:10px;align-items:flex-start}figure{margin:0}img{display:block;border:1px solid #c9d4e3;background:#fff}figcaption{margin-top:4px}</style><h1>${title}</h1><div>${cells}</div>`);
  const size = await page.evaluate(() => ({ w: document.body.scrollWidth, h: document.body.scrollHeight }));
  await page.setViewportSize({ width: Math.min(size.w, 4000), height: size.h });
  await page.screenshot({ path: path.join(out, file), type: "jpeg", quality: 82 });
  await page.close();
}
/* Pause the running animations and transitions inside `scope` at the same moment, then seek. */
const freeze = (page, scope = "body") => page.evaluate(scope => {
  window.__frozen = document.getAnimations().filter(a => a.playState !== "finished" && a.effect?.target?.closest?.(scope));
  window.__frozen.forEach(a => a.pause()); return window.__frozen.length;
}, scope);
const seek = (page, t) => page.evaluate(t => window.__frozen.forEach(a => { const d = a.effect.getComputedTiming().delay || 0; a.currentTime = Math.min(t, d + a.effect.getComputedTiming().activeDuration); }), t);
const finish = page => page.evaluate(() => window.__frozen.forEach(a => { try { a.finish(); } catch { a.cancel(); } }));
const swaps = page => page.evaluate(() => (window.__swaps || []).length);

if (want("arrow")) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })));
  const page = await ctx.newPage();
  await page.goto(url + "#/home"); await page.waitForTimeout(700);
  await page.evaluate(() => { document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }); });
  await page.waitForTimeout(400);
  const tile = page.locator(".tiles .tile").first();
  const tb = await tile.boundingBox(), ab = await tile.locator(".aswap svg").boundingBox();
  ok("Nothing plays on load", await swaps(page) === 0);
  // 1. Moving over the tile body (name, number, empty space) does not trigger it.
  await page.mouse.move(tb.x + 20, tb.y + tb.height - 20, { steps: 6 });
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 6 });
  await page.mouse.move(ab.x - 14, ab.y + 9, { steps: 4 }); // just outside the 9px hover area
  await page.waitForTimeout(300);
  ok("Hovering the tile away from the arrow does not play it", await swaps(page) === 0, `${await swaps(page)} plays`);
  // 2. Into the arrow area: waits ~80ms of intent, then plays once.
  await page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2, { steps: 3 });
  await page.waitForTimeout(30);
  const early = await swaps(page);
  await page.waitForTimeout(90);
  const started = await swaps(page);
  ok("A brief pass does not play; ~80ms of hover does", early === 0 && started === 1, `after 30ms ${early}, after 120ms ${started}`);
  // Frames of the travel.
  await freeze(page, ".tiles .tile:first-child .aswap");
  const timing = await page.evaluate(() => { const a = window.__frozen.find(x => x.effect.target.tagName === "g"); const t = a.effect.getComputedTiming(); return { duration: t.duration, easing: t.easing }; });
  ok("Duration 620ms, easing cubic-bezier(.45,0,.2,1)", timing.duration === 620 && /0\.45, 0, 0\.2, 1/.test(timing.easing), JSON.stringify(timing));
  const frames = [];
  for (const t of [0, 100, 200, 310, 420, 520, 619]) {
    await seek(page, t);
    frames.push({ label: `${t} ms`, buf: await page.screenshot({ clip: { x: ab.x - 22, y: ab.y - 16, width: ab.width + 44, height: ab.height + 32 } }) });
  }
  await strip(frames, "arrow-frames.jpg", "ArrowSwap on a category tile: the arrow leaves up-right as the second one follows (620ms)");
  // Unfreeze and let it run on from where it started, as a person would see it.
  await page.evaluate(() => window.__frozen.forEach(a => { a.currentTime = 0; a.play(); }));
  // 3. Leave and come back while it plays: no restart.
  await page.waitForTimeout(150);
  await page.mouse.move(ab.x - 40, ab.y + 40, { steps: 2 });
  await page.waitForTimeout(40);
  await page.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2, { steps: 2 });
  await page.waitForTimeout(150);
  ok("Re-entering while it plays does not restart it", await swaps(page) === 1, `${await swaps(page)} plays`);
  await page.waitForTimeout(500);
  // 4. Leaving does nothing.
  await page.mouse.move(tb.x + 10, tb.y + tb.height - 10, { steps: 4 });
  await page.waitForTimeout(800);
  ok("Leaving does not play it", await swaps(page) === 1, `${await swaps(page)} plays`);
  // 5. Scrolling arrows under a still pointer does not play them.
  const before = await swaps(page);
  const b2 = await page.locator(".tiles .tile").nth(2).locator(".aswap svg").boundingBox();
  await page.mouse.move(b2.x + 9, b2.y - 60, { steps: 3 });
  await page.waitForTimeout(150);
  for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, 15); await page.waitForTimeout(60); }
  await page.waitForTimeout(500);
  ok("Scrolling an arrow under a still pointer does not play it", await swaps(page) === before, `${await swaps(page) - before} extra plays`);
  await ctx.close();

  // 6. Touch: a tap plays it once; a swipe that starts on a tile does not.
  const tctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
  await tctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })));
  const tp = await tctx.newPage();
  await tp.goto(url + "#/home"); await tp.waitForTimeout(700);
  await tp.evaluate(() => document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }));
  await tp.waitForTimeout(300);
  const t0 = await tp.locator(".tiles .tile").first().boundingBox();
  const cdp = await tctx.newCDPSession(tp);
  const touch = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
  await touch("touchStart", t0.x + 30, t0.y + 30);
  for (let i = 1; i <= 6; i++) { await touch("touchMove", t0.x + 30, t0.y + 30 - i * 12); await tp.waitForTimeout(8); }
  await touch("touchEnd");
  await tp.waitForTimeout(300);
  ok("A swipe that starts on a tile does not play the arrow", await swaps(tp) === 0, `${await swaps(tp)} plays`);
  await tp.evaluate(() => document.getElementById("categories").scrollIntoView({ block: "center", behavior: "instant" }));
  await tp.waitForTimeout(200);
  const t1 = await tp.locator(".tiles .tile").first().boundingBox();
  await tp.evaluate(() => addEventListener("hashchange", e => e.stopImmediatePropagation(), { capture: true, once: true })); // keep the tile on screen for the check
  await tp.touchscreen.tap(t1.x + 30, t1.y + 30);
  await tp.waitForTimeout(100);
  ok("A tap plays it once", await swaps(tp) === 1, `${await swaps(tp)} plays`);
  await tctx.close();
}

if (want("drawer")) {
  const timingOf = (page, sel) => page.evaluate(sel => document.querySelector(sel)?.getAnimations().map(a => { const t = a.effect.getComputedTiming(); return { prop: a.transitionProperty || a.animationName, duration: t.duration, delay: t.delay, easing: t.easing }; }) || [], sel);
  for (const [w, h] of [[390, 844], [820, 1180]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, userAgent: devices[w < 600 ? "iPhone 14 Pro" : "iPad Pro 11"].userAgent });
    await ctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [{ sku: "EP01-A02", qty: 1 }, { sku: "EP05-A03", qty: 2 }, { sku: "EP09-A07", qty: 1 }], top: "a", reduce: false })));
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e)));
    await page.goto(url + "#/shop"); await page.waitForTimeout(600);
    await page.evaluate(() => scrollTo(0, 500)); await page.waitForTimeout(300);
    const y0 = await page.evaluate(() => scrollY);
    for (const which of ["menu", "cart"]) {
      const opener = w < 600 ? `.dock [data-ov=${which}]` : `.hdr [data-ov=${which}]`;
      // Click where it is, as a person would. (locator.click() first scrolls a sticky header button
      // "into view", which on the tablet scrolls the page to the top before the drawer even opens.)
      const ob = await page.locator(opener).boundingBox();
      await page.mouse.click(ob.x + ob.width / 2, ob.y + ob.height / 2);
      await page.waitForSelector(".ov.open", { state: "attached" });
      await freeze(page, ".ov");
      const t = { panel: await timingOf(page, ".drawer"), blue: await timingOf(page, ".dl-blue"), green: await timingOf(page, ".dl-green") };
      const pt = t.panel.find(x => x.prop === "transform"), bt = t.blue[0], gt = t.green[0];
      ok(`${w}: ${which} drawer enters like SlideOver (panel 630ms after 180ms; blue 510ms; green +95ms)`, pt?.duration === 630 && pt?.delay === 180 && /0\.22, 0\.75, 0\.24, 1/.test(pt?.easing) && bt?.duration === 510 && gt?.delay === 95, JSON.stringify({ pt, bt, gt }));
      const frames = [];
      for (const ms of [0, 120, 240, 360, 480, 640, 820, 1100]) {
        await seek(page, ms);
        frames.push({ label: `${ms} ms`, buf: await page.screenshot({ scale: "css", clip: { x: 0, y: 0, width: w, height: h } }) });
      }
      await finish(page);
      await page.evaluate(() => document.querySelector(".ov")?.classList.add("settled"));
      await page.waitForTimeout(150);
      const box = await page.locator(".drawer").boundingBox();
      if (w < 600) ok(`${w}: a dimmed sliver of page stays visible beside the ${which}`, box.x >= 40 && box.x <= 64, `drawer starts at x=${Math.round(box.x)}`);
      else ok(`${w}: ${which} drawer is the desktop width (464px)`, Math.round(box.width) === 464, `${Math.round(box.width)}px`);
      // Wheel and drag on the dimmed sliver must not move the page.
      await page.mouse.move(12, h / 2); await page.mouse.wheel(0, 500); await page.waitForTimeout(150);
      ok(`${w}: page behind the ${which} does not scroll`, await page.evaluate(() => scrollY) === y0, `${y0} -> ${await page.evaluate(() => scrollY)}`);
      // Close: hold back the removal timer so the leaving frames can be photographed.
      await page.evaluate(() => { const st = window.setTimeout; window.__st = st; window.setTimeout = (f, ms, ...a) => ms === 440 ? 0 : st(f, ms, ...a); });
      await page.locator(".dclose").click();
      await page.waitForSelector(".ov:not(.open)", { state: "attached" });
      await freeze(page, ".ov");
      const leave = (await timingOf(page, ".drawer")).find(x => x.prop === "transform");
      ok(`${w}: ${which} drawer leaves in 420ms, accelerating`, leave?.duration === 420 && /0\.4, 0, 1, 1/.test(leave?.easing), JSON.stringify(leave));
      const out2 = [];
      for (const ms of [0, 100, 200, 300, 419]) { await seek(page, ms); out2.push({ label: `${ms} ms`, buf: await page.screenshot({ scale: "css" }) }); }
      await finish(page);
      await page.evaluate(() => { window.setTimeout = window.__st; document.getElementById("ov").innerHTML = ""; document.documentElement.classList.remove("locked"); });
      await strip([...frames.map(f => ({ ...f, label: "open " + f.label })), ...out2.map(f => ({ ...f, label: "close " + f.label }))].map(f => f), `drawer-${which}-${w}.jpg`, `${which === "menu" ? "Menu" : "Cart"} drawer at ${w}x${h}: opening (blue, green, drawer, stagger), then closing`, w < 600 ? 190 : 250);
      await page.waitForTimeout(200);
    }
    ok(`${w}: no page errors with the drawers`, errors.length === 0, errors.join("; "));
    await ctx.close();
  }
}

if (want("paging")) {
  // The range in words ("1–12 of 48"); the "/" of the narrow-phone form is left out.
  const range = page => page.evaluate(() => { const c = document.querySelector(".ptools .range")?.cloneNode(true); c?.querySelector(".r-slash")?.remove(); return c?.textContent.replace(/\s+/g, " ").trim(); });
  const clickAt = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  // Phones have no small top pager (cd405bdb): Next is in the pager below the products there.
  const nextPage = async (page, w) => {
    const sel = w < 600 ? ".pager [data-step='1']" : ".pmini [data-step='1']";
    if (w < 600) { await page.evaluate(s => document.querySelector(s).scrollIntoView({ block: "center", behavior: "instant" }), sel); await page.waitForTimeout(150); }
    await clickAt(page, sel);
  };
  for (const [w, h, lang] of [[390, 844, "en"], [1440, 900, "sw"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(w < 1280 ? { isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent } : {}) });
    await ctx.addInitScript(l => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: "a", reduce: false })); sessionStorage.setItem("seeded", "1"); } }, lang);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e)));
    await page.goto(url + "#/shop"); await page.waitForTimeout(700);
    const of = lang === "en" ? "of" : "kati ya";
    ok(`${w}: the range reads 1–12 ${of} 48 with 12 per page`, (await range(page)) === `1–12 ${of} 48`, await range(page));
    // Next page (below the products on phones, the compact pager at the top elsewhere): frames of
    // the cross-slide, roll and glide.
    await nextPage(page, w);
    await freeze(page, "[data-results]");
    const frames = [];
    for (const ms of [0, 90, 180, 280, 400, 560, 760]) { await seek(page, ms); frames.push({ label: `${ms} ms`, buf: await page.screenshot({ scale: "css" }) }); }
    await finish(page); await page.waitForTimeout(100);
    await strip(frames, `paging-next-${w}.jpg`, `Next page at ${w}x${h} (${lang.toUpperCase()}): the old cards slide out left as the new ones slide in from the right, the numbers roll, the page pill glides`, w < 600 ? 190 : 360);
    ok(`${w}: next page reads 13–24 ${of} 48`, (await range(page)) === `13–24 ${of} 48`, await range(page));
    ok(`${w}: the address keeps the page (page=2)`, /page=2/.test(await page.evaluate(() => location.hash)));
    // The bottom pager: jump to page 4, back up to the top of the results.
    await page.evaluate(() => document.querySelector(".pager").scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(150);
    await clickAt(page, '.pager [data-p="4"]'); await page.waitForTimeout(900);
    const top = await page.evaluate(() => document.querySelector(".ptools").getBoundingClientRect().top);
    ok(`${w}: the bottom pager goes to 37–48 and brings the top of the results into view`, (await range(page)) === `37–48 ${of} 48` && top > 0 && top < 260, `${await range(page)}, toolbar at ${Math.round(top)}px`);
    ok(`${w}: the page pill sits on page 4`, await page.evaluate(() => { const g = document.querySelector(".pg-nums .glide"), on = document.querySelector('.pg-nums [aria-current="page"]'); return on?.textContent === "4" && Math.abs(g.getBoundingClientRect().left - on.getBoundingClientRect().left) < 1; }));
    // Per page 24 keeps the first product in view: from 37–48 to 25–48.
    // Products per page is a Glide Select: open it, then choose "24 per page".
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(150);
    await clickAt(page, "[data-per]"); await page.waitForTimeout(450);
    await clickAt(page, '.gsel-menu .gsel-o[data-i="1"]'); await page.waitForTimeout(700);
    ok(`${w}: 24 per page keeps the first product (25–48 ${of} 48)`, (await range(page)) === `25–48 ${of} 48`, await range(page));
    // Density: frames of the reflow.
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(200);
    const last = await page.evaluate(() => { const b = [...document.querySelectorAll(".ptools [data-act=dens]")]; return b.length; });
    await clickAt(page, `.ptools [data-act=dens] >> nth=${last - 1}`);
    await freeze(page, "[data-results]");
    const rf = [];
    for (const ms of [0, 120, 240, 360, 479]) { await seek(page, ms); rf.push({ label: `${ms} ms`, buf: await page.screenshot({ scale: "css" }) }); }
    await finish(page); await page.waitForTimeout(100);
    await strip(rf, `paging-density-${w}.jpg`, `Products per row at ${w}x${h}: the cards move from where they were to their new places`, w < 600 ? 190 : 360);
    const cols = await page.evaluate(() => getComputedStyle(document.querySelector("[data-grid]")).gridTemplateColumns.split(" ").length);
    ok(`${w}: the most-per-row choice gives ${w < 600 ? 3 : 5} columns`, cols === (w < 600 ? 3 : 5), `${cols} columns`);
    // Remembered after a reload.
    await page.reload(); await page.waitForTimeout(700);
    const kept = await page.evaluate(() => ({ per: document.querySelector("[data-per] .gsel-l").textContent.match(/\d+/)[0], cols: getComputedStyle(document.querySelector("[data-grid]")).gridTemplateColumns.split(" ").length }));
    ok(`${w}: per page and per row are remembered after a reload`, kept.per === "24" && kept.cols === (w < 600 ? 3 : 5), JSON.stringify(kept));
    // Filtering returns to page 1.
    await nextPage(page, w); await page.waitForTimeout(700);
    const p2 = await range(page);
    await page.evaluate(() => (document.querySelector(".stb [data-act=sort], .side [data-act=sort][data-s=az]") || document.querySelector(".stb [data-c=laundry-care]"))?.click()); await page.waitForTimeout(600);
    ok(`${w}: changing the order or category returns to page 1`, /^1–/.test(await range(page)) && /^25–/.test(p2), `${p2} -> ${await range(page)}`);
    // Reduced motion: a page change is a quick fade, with no sliding copy of the old cards.
    await page.evaluate(() => window.postMessage({ jojo: "cmd", reduce: true }, "*")); await page.waitForTimeout(400);
    await page.evaluate(() => window.postMessage({ jojo: "cmd", screen: "shop" }, "*")); await page.waitForTimeout(500);
    await nextPage(page, w);
    const rm = await page.evaluate(() => ({ ghost: !!document.querySelector(".grid.ghost"), anims: document.getAnimations().filter(a => a.effect?.target?.closest?.("[data-results]")).map(a => a.effect.getComputedTiming().duration) }));
    ok(`${w}: reduced motion: page change is a quick fade (no slide)`, !rm.ghost && rm.anims.length > 0 && rm.anims.every(d => d <= 160), JSON.stringify(rm));
    ok(`${w}: no page errors while paging`, errors.length === 0, errors.join("; "));
    await ctx.close();
  }
}

if (want("qty")) {
  // The card's quantity bar = CardStepper (brain/ANIMATIONS.md): one mounted bar that never changes
  // size or place. Opening: the plus glides from the centre to the right end in 300ms with
  // cubic-bezier(.34,1.45,.64,1) (a little past it, then back) as the blue eases to the tint
  // (300ms); the bin and the count come in from the left over 200ms after 100ms. Closing: they fade
  // in 100ms and slide back in 160ms while the plus returns to the centre and the blue fills in.
  // Reduced motion and a saved quantity show no movement.
  for (const [w, h, cls, dens, where] of [[360, 800, "phone", 3, "3 per row"], [390, 844, "phone", 2, "2 per row"], [820, 1180, "tablet", 3, "tablet, 3 per row"], [1440, 900, "laptop", 4, "laptop, 4 per row"]]) {
    for (const lang of ["en", "sw"]) {
      const touch = w < 1280;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, ...(touch ? { isMobile: true, hasTouch: true, userAgent: devices[w < 600 ? "iPhone 14 Pro" : "iPad Pro 11"].userAgent } : {}) });
      await ctx.addInitScript(([l, c, n]) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: "a", reduce: false, view: { per: 12, dens: { [c]: n } } })); sessionStorage.setItem("seeded", "1"); } }, [lang, cls, dens]);
      const page = await ctx.newPage();
      const errors = []; page.on("pageerror", e => errors.push(String(e)));
      await page.goto(url + "#/shop"); await page.waitForTimeout(800);
      const CARD = ".grid[data-grid] > .pc";
      await page.evaluate(s => { const c = document.querySelector(s); c.scrollIntoView({ block: "center", behavior: "instant" }); window.__q = c.querySelector(".qs"); window.__c = c; }, CARD);
      await page.waitForTimeout(250);
      // The bar's box and the card's; the plus's centre from the bar's left edge; the count's opacity; the painted colour.
      const geo = () => page.evaluate(() => { const q = window.__q, r = q.getBoundingClientRect(), c = window.__c.getBoundingClientRect(), p = q.querySelector(".qs-pi svg").getBoundingClientRect();
        return { bar: [r.left, r.top, r.width, r.height].map(v => v.toFixed(1)).join(","), w: r.width, card: [c.left, c.top, c.width, c.height].map(v => Math.round(v)).join(","), plus: +((p.left + p.right) / 2 - r.left).toFixed(1), inner: +(+getComputedStyle(q.querySelector(".qs-n")).opacity).toFixed(2), bg: getComputedStyle(q, "::before").backgroundColor }; });
      const clip = await page.evaluate(() => { const r = window.__c.getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: Math.min(innerWidth - Math.max(0, r.left - 8), r.width + 16), height: r.height + 16 }; });
      const press = async part => { const b = await page.evaluate(s => { const r = window.__q.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, part); if (touch) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); };
      const times = () => page.evaluate(() => window.__q.getAnimations({ subtree: true }).map(a => { const t = a.effect.getComputedTiming(), tg = a.effect.target; return { el: (tg.className.baseVal ?? tg.className).split(" ")[0] + (a.effect.pseudoElement || ""), prop: a.transitionProperty, duration: t.duration, delay: t.delay, easing: t.easing }; }));
      const g0 = await geo();
      // Open.
      await press(".qs-add");
      const pop = await page.evaluate(() => !!document.querySelector("[data-badge].pop"));
      await freeze(page, CARD);
      const to = await times();
      const tb = to.find(x => x.el === "qs::before" && x.prop === "background-color"), tp = to.find(x => x.el === "qs-pi" && x.prop === "transform"), tn = to.find(x => x.el === "qs-n" && x.prop === "opacity"), tm = to.find(x => x.el === "qs-n" && x.prop === "transform");
      const frames = [], gs = [];
      for (const ms of [0, 50, 100, 150, 200, 250, 300, 450]) { await seek(page, ms); gs.push({ ms, ...(await geo()) }); frames.push({ label: `open ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(80);
      const g1 = await geo();
      // Close: the bin at quantity 1.
      await press(".qs-dec");
      await freeze(page, CARD);
      const tc = await times(), cn = tc.find(x => x.el === "qs-n" && x.prop === "opacity"), cm = tc.find(x => x.el === "qs-n" && x.prop === "transform");
      const cs = [];
      for (const ms of [0, 50, 100, 150, 200, 300]) { await seek(page, ms); cs.push({ ms, ...(await geo()) }); frames.push({ label: `close ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(80);
      // With a mouse, the pointer still rests on the bar and shows its hover blue: move it away first.
      if (!touch) { await page.mouse.move(2, 2); await page.waitForTimeout(400); }
      const g2 = await geo();
      await strip(frames, `qty-${w}-${lang}.jpg`, `Quantity bar at ${w}x${h} (${lang.toUpperCase()}, ${where}): the same bar morphs in place: the plus glides to the right end as the blue turns to the tint, the bin and count come in after 100ms; then the bin closes it`, w < 600 ? 150 : 220);
      const tag = `${w} ${lang.toUpperCase()}`, all = [...gs, ...cs], end = g0.w - 22;
      ok(`${tag}: opening: the plus glides 300ms cubic-bezier(0.34,1.45,0.64,1); blue to tint 300ms; bin and count 200ms after 100ms`, tp?.duration === 300 && /0\.34, 1\.45, 0\.64, 1/.test(tp?.easing) && tb?.duration === 300 && tn?.duration === 200 && tn?.delay === 100 && tm?.duration === 200 && tm?.delay === 100, JSON.stringify({ tp, tb, tn, tm }));
      ok(`${tag}: closing: the bin and count fade in 100ms and slide back in 160ms`, cn?.duration === 100 && cm?.duration === 160 && cn.delay === 0, JSON.stringify({ cn, cm }));
      ok(`${tag}: one bar, the same size and place in every frame (${Math.round(g0.w)}x44); the card never moves or resizes`, all.every(g => g.bar === g0.bar && g.card === g0.card) && /,44\.0$/.test(g0.bar), [...new Set(all.map(g => g.bar))].join(" | "));
      ok(`${tag}: the plus starts in the centre, glides a little past the right end, settles 22px from it, and returns to the centre at zero`, Math.abs(g0.plus - g0.w / 2) < 1 && Math.max(...gs.map(g => g.plus)) > end + 1 && Math.abs(g1.plus - end) < .6 && Math.abs(g2.plus - g0.w / 2) < 1, `${gs.map(g => `${g.ms}:${g.plus}`).join(" ")} | closed ${g2.plus}`);
      ok(`${tag}: the bin and count stay hidden for the first 100ms, then show; gone by 100ms on closing; blue → tint → blue`, gs.filter(g => g.ms <= 100).every(g => g.inner === 0) && gs.at(-1).inner === 1 && cs.filter(g => g.ms >= 100).every(g => g.inner === 0) && g0.bg !== g1.bg && g2.bg === g0.bg, `${gs.map(g => `${g.ms}:${g.inner}`).join(" ")} | ${cs.map(g => `${g.ms}:${g.inner}`).join(" ")} | ${g0.bg} → ${g1.bg} → ${g2.bg}`);
      ok(`${tag}: the cart badge pulses on add`, pop);
      // A saved quantity shows the open bar with no movement (after a reload with it in the cart).
      await press(".qs-add"); await page.waitForTimeout(400);
      await page.reload(); await page.waitForTimeout(900);
      const saved = await page.evaluate(s => { const q = document.querySelector(s).querySelector(".qs"); return { open: q.dataset.open, motion: q.hasAttribute("data-motion"), running: q.getAnimations({ subtree: true }).length }; }, CARD);
      ok(`${tag}: a saved quantity shows the open bar without any movement`, saved.open === "true" && !saved.motion && saved.running === 0, JSON.stringify(saved));
      // Reduced motion: instant (no transition).
      await page.evaluate(() => window.postMessage({ jojo: "cmd", reduce: true }, "*")); await page.waitForTimeout(400);
      await page.evaluate(s => { const c = document.querySelectorAll(s)[1]; c.scrollIntoView({ block: "center", behavior: "instant" }); window.__q = c.querySelector(".qs"); window.__c = c; }, CARD);
      await page.waitForTimeout(150);
      await press(".qs-add");
      const rm = await page.evaluate(() => ({ running: window.__q.getAnimations({ subtree: true }).length, w: Math.round(window.__q.getBoundingClientRect().width), open: window.__q.dataset.open }));
      ok(`${tag}: reduced motion opens it instantly`, rm.running === 0 && rm.open === "true", JSON.stringify(rm));
      ok(`${tag}: no page errors`, errors.length === 0, errors.join("; "));
      await ctx.close();
    }
  }
}

if (want("gsel")) {
  // Products per page = Glide Select (brain/ANIMATIONS.md): 180ms corner opening, 120ms close,
  // 220ms gliding highlight, tick on the chosen row, chevron turns in 200ms, label settles in 160ms,
  // rows rise in over 380ms 22ms apart. Clear of the bars; above the trigger when below is short.
  for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
    for (const lang of ["en", "sw"]) {
      const touch = w < 1280;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, ...(touch ? { isMobile: true, hasTouch: true, userAgent: devices[w < 600 ? "iPhone 14 Pro" : "iPad Pro 11"].userAgent } : {}) });
      await ctx.addInitScript(l => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: "a", reduce: false, view: { per: 12, dens: {} } })); sessionStorage.setItem("seeded", "1"); } }, lang);
      const page = await ctx.newPage();
      const errors = []; page.on("pageerror", e => errors.push(String(e)));
      await page.goto(url + "#/shop"); await page.waitForTimeout(800);
      const tag = `${w} ${lang.toUpperCase()}`;
      const press = async sel => { const b = await page.locator(sel).first().boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
      const clip = await page.evaluate(() => { const r = document.querySelector("[data-per]").getBoundingClientRect(); const x = Math.max(0, Math.min(r.left - 24, innerWidth - 260)); return { x, y: Math.max(0, r.top - 16), width: Math.min(260, innerWidth - x), height: 230 }; });
      // A CSS animation's curve is on its keyframes; a transition's and a script's on its timing.
      const timing = (sel, sub = false) => page.evaluate(([s, sub]) => [...document.querySelectorAll(s)].flatMap(el => el.getAnimations({ subtree: sub })).map(a => { const t = a.effect.getComputedTiming(), css = a instanceof CSSAnimation; return { name: css ? a.animationName : a instanceof CSSTransition ? a.transitionProperty : "script", duration: t.duration, delay: t.delay, easing: css ? a.effect.getKeyframes()[0].easing : t.easing }; }), [sel, sub]);
      const frames = [];
      // Open.
      await press("[data-per]");
      await freeze(page, ".gsel-menu, .gsel");
      const open = await timing(".gsel-menu"), rows = (await timing(".gsel-o")).filter(a => a.name === "script"), chev = await timing(".gsel-c");
      for (const ms of [0, 45, 90, 135, 180, 260, 400]) { await seek(page, ms); frames.push({ label: `open ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(60);
      const m = await page.evaluate(() => {
        const t = document.querySelector("[data-per]").getBoundingClientRect(), mm = document.querySelector(".gsel-menu"), r = mm.getBoundingClientRect(), dock = document.querySelector(".dock"), dr = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect().top : innerHeight;
        return { below: r.top >= t.bottom + 5, inside: r.left >= 11.5 && r.right <= innerWidth - 11.5 && r.bottom <= dr - 7.5, origin: getComputedStyle(mm).transformOrigin, rows: [...mm.querySelectorAll(".gsel-o")].map(o => Math.round(o.getBoundingClientRect().height)), tick: mm.querySelector('[aria-selected="true"] .gsel-k:not(.off)') ? mm.querySelector('[aria-selected="true"]').textContent.trim() : null, expanded: document.querySelector("[data-per]").getAttribute("aria-expanded"), still: document.documentElement.classList.contains("locked") };
      });
      ok(`${tag}: opens from its corner in 180ms (scale .95 → 1, cubic-bezier(.23,1,.32,1)); rows rise in over 380ms, 22ms apart; chevron turns in 200ms`,
        open.some(a => a.name === "gs-open" && a.duration === 180 && /0\.23, 1, 0\.32, 1/.test(a.easing)) && rows.length === 3 && rows.every(a => a.duration === 380) && rows.map(a => a.delay).join() === "0,22,44" && chev.some(a => a.duration === 200), JSON.stringify({ open, rows: rows.map(a => a.delay), chev }));
      ok(`${tag}: below the trigger, from its top corner; inside the screen and clear of the bottom bar; 44px rows; tick on "12"; the page held still`, m.below && m.inside && /^0px 0px/.test(m.origin) && m.rows.every(x => x === 44) && /12/.test(m.tick) && m.expanded === "true" && m.still, JSON.stringify(m));
      // The highlight glides down a row (keyboard, which also works on touch devices).
      await page.keyboard.press("ArrowDown");
      await freeze(page, ".gsel-menu");
      const glide = await timing(".gsel-pill");
      for (const ms of [0, 55, 110, 165, 220]) { await seek(page, ms); frames.push({ label: `glide ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page);
      ok(`${tag}: the highlight glides between rows in 220ms`, glide.some(a => a.name === "transform" && a.duration === 220 && /0\.23, 1, 0\.32, 1/.test(a.easing)), JSON.stringify(glide));
      // Choose "24 per page": closes in 120ms and the label settles in 160ms.
      await page.keyboard.press("Enter");
      await freeze(page, ".gsel-menu, .gsel");
      const close = await timing(".gsel-menu"), swap = await timing(".gsel-l");
      for (const ms of [0, 40, 80, 120]) { await seek(page, ms); frames.push({ label: `close ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(400);
      const after = await page.evaluate(() => ({ label: document.querySelector("[data-per] .gsel-l").textContent.trim(), range: document.querySelector(".ptools .range").textContent.replace(/\s+/g, " ").trim(), menus: document.querySelectorAll(".gsel-menu").length, focus: document.activeElement?.matches("[data-per]"), locked: document.documentElement.classList.contains("locked") }));
      ok(`${tag}: choosing closes it in 120ms; the label settles in 160ms; 24 per page; focus stays on the trigger`, close.some(a => a.name === "gs-close" && a.duration === 120) && swap.some(a => a.name === "gs-swap" && a.duration === 160) && /24/.test(after.label) && /^1\s*–\s*24/.test(after.range) && after.menus === 0 && after.focus && !after.locked, JSON.stringify({ close, swap, after }));
      await strip(frames, `gsel-${w}-${lang}.jpg`, `Glide Select (products per page) at ${w}x${h} (${lang.toUpperCase()}): opens from its corner, the highlight glides a row down, then choosing closes it`, 200);
      // Short of room below: the per-page picker sits near the top of the shop, so a spacer pushes it
      // down to 70px above the bottom bar (or the screen's edge). It must open above, clear of the bars.
      await page.evaluate(() => { const r = document.querySelector("[data-per]").getBoundingClientRect(), dock = document.querySelector(".dock"), floor = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect().top : innerHeight; document.querySelector("[data-ptools]").style.marginTop = floor - 70 - r.bottom + "px"; });
      await page.waitForTimeout(200);
      await press("[data-per]"); await page.waitForTimeout(400);
      const flip = await page.evaluate(() => { const t = document.querySelector("[data-per]").getBoundingClientRect(), mm = document.querySelector(".gsel-menu"), r = mm.getBoundingClientRect(); const bars = [...document.querySelectorAll(".hdr, .stb, .catnav")].filter(b => getComputedStyle(b).display !== "none" && b.getBoundingClientRect().bottom > 0 && b.getBoundingClientRect().top < innerHeight / 2).map(b => b.getBoundingClientRect().bottom); return { side: mm.dataset.side, above: r.bottom <= t.top - 5, clear: r.top >= Math.max(0, ...bars) + 7.5, origin: getComputedStyle(mm).transformOrigin }; });
      ok(`${tag}: near the bottom it opens above the trigger, from its bottom corner, clear of the top bars`, flip.side === "top" && flip.above && flip.clear && /^0px \d+(\.\d+)?px/.test(flip.origin) && !/^0px 0px/.test(flip.origin), JSON.stringify(flip));
      await page.evaluate(() => { document.querySelector("[data-ptools]").style.marginTop = ""; });
      // Escape closes it (keyboard), focus stays.
      await page.locator("[data-per]").focus(); await page.keyboard.press("Escape"); await page.waitForTimeout(250);
      ok(`${tag}: Escape closes it`, await page.evaluate(() => !document.querySelector('.gsel-menu:not([data-state="closing"])') && document.activeElement?.matches("[data-per]")));
      // Reduced motion: no movement at all.
      await page.evaluate(() => window.postMessage({ jojo: "cmd", reduce: true }, "*")); await page.waitForTimeout(400);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(200);
      await press("[data-per]");
      const rm = await page.evaluate(() => ({ anims: [...document.querySelectorAll(".gsel-menu, .gsel")].flatMap(el => el.getAnimations({ subtree: true })).length, open: !!document.querySelector(".gsel-menu") }));
      ok(`${tag}: reduced motion opens it with no movement`, rm.open && rm.anims === 0, JSON.stringify(rm));
      ok(`${tag}: no page errors`, errors.length === 0, errors.join("; "));
      await ctx.close();
    }
  }
}

if (want("audit")) {
  // brain/ANIMATIONS.md, frame by frame: Rubber Segment, the product page (size, add to cart), the
  // filter sheet, folds, search, cart lines, loaders, the logo loop, and on a PC the hero's View
  // Product button and Shop By Need. Script-driven motion (the segment's thumb, the logo loop) runs
  // on Playwright's clock, so its frames are exact; CSS and WAAPI motion is frozen and sought.
  const SEG_EASE = /0\.23, 1, 0\.32, 1/;
  for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]]) {
    for (const lang of ["en", "sw"]) {
      const touch = w < 1280, tag = `${w} ${lang.toUpperCase()}`;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(touch ? { isMobile: true, hasTouch: true, userAgent: devices[w < 600 ? "iPhone 14 Pro" : "iPad Pro 11"].userAgent } : {}) });
      await ctx.addInitScript(l => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: "a", reduce: false, view: { per: 12, dens: {} } })); sessionStorage.setItem("seeded", "1"); } }, lang);
      const page = await ctx.newPage();
      const errors = []; page.on("pageerror", e => errors.push(String(e)));
      await page.clock.install();
      const tapAt = async sel => { const b = await page.locator(sel).first().boundingBox(); if (touch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
      const shot = clip => page.screenshot({ scale: "css", clip });
      const timing = sel => page.evaluate(s => [...document.querySelectorAll(s)].flatMap(el => el.getAnimations({ subtree: true })).map(a => { const t = a.effect.getComputedTiming(), css = a instanceof CSSAnimation; return { name: css ? a.animationName : a instanceof CSSTransition ? a.transitionProperty : "script", target: (a.effect.target.className?.baseVal ?? a.effect.target.className ?? "").split(" ")[0], duration: t.duration, delay: t.delay, easing: css ? a.effect.getKeyframes()[0].easing : t.easing }; }), sel);

      // 1. Rubber Segment: the category filter (the strip on phones and tablets, the bar on a PC).
      await page.goto(url + "#/shop"); await page.waitForTimeout(900);
      const SEG = w >= 1000 ? '[data-rs="catnav"]' : '[data-rs="cats"]';
      const seg = () => page.evaluate(s => { const el = document.querySelector(s), st = el._rs; return { at: +el.dataset.at, L: +st.L.toFixed(1), R: +st.R.toFixed(1), slots: st.slots.map(x => [Math.round(x.l), Math.round(x.r)]), loader: !!el.querySelector(".rs-i[data-pending] .latt") }; }, SEG);
      const segClip = await page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: Math.max(0, r.left - 6), y: Math.max(0, r.top - 6), width: Math.min(innerWidth - Math.max(0, r.left - 6), 560), height: r.height + 12 }; }, SEG);
      const now = await page.evaluate(() => Date.now());
      await page.clock.pauseAt(now + 200);
      await page.locator(`${SEG} .rs-i`).nth(2).click();   // "Kitchen" / "Jikoni"
      const frames = [], samples = [];
      for (let ms = 0; ms <= 700; ms += 35) { samples.push({ ms, ...(await seg()) }); if ([0, 105, 175, 280, 385, 490, 700].includes(ms)) frames.push({ label: `${ms} ms`, buf: await shot(segClip) }); await page.clock.runFor(35); }
      await page.clock.resume(); await page.waitForTimeout(700);
      const end = await seg(), [a, b] = [samples[0].slots[0], samples[0].slots[2]];
      const stretched = samples.some(s => s.L <= a[0] + 2 && s.R >= b[1] - 3);
      const squash = samples.some(s => s.L > b[0] + 1.5);
      const loaderShown = samples.some(s => s.loader);
      await strip(frames, `rubber-${w}-${lang}.jpg`, `Rubber Segment (category) at ${w}x${h} (${lang.toUpperCase()}): the thumb stretches across, springs onto "Kitchen" with a 3px squash, the loader shows while the results load`, 0);
      ok(`${tag}: Rubber Segment stretches over both items, then the lead edge lands and the trailing edge squashes 3px and settles`, stretched && squash && end.at === 2 && Math.abs(end.L - b[0]) < 1 && Math.abs(end.R - b[1]) < 1, samples.filter((_, i) => i % 2 === 0).map(s => `${s.ms}:${s.L}-${s.R}`).join(" "));
      ok(`${tag}: the loader shows in the chosen category while its results load; then only the results change`, loaderShown && /kitchen/.test(await page.evaluate(() => location.hash)) && await page.evaluate(() => !!document.querySelector("[data-results] .grid")), JSON.stringify({ loaderShown }));
      // The choice ends up in full view: clear of the strip's faded end (phones and tablets).
      const inView = await page.evaluate(s => { const el = document.querySelector(s), strip = el.parentElement, i = el.querySelectorAll(":scope > .rs-i")[+el.dataset.at], b = strip.getBoundingClientRect(), r = i.getBoundingClientRect(), fade = strip.matches(".cats") ? strip.clientWidth * .15 : 0; return { ok: r.left >= b.left - .5 && r.right <= b.right - fade + .5, r: [Math.round(r.left), Math.round(r.right)], clear: [Math.round(b.left), Math.round(b.right - fade)] }; }, SEG);
      ok(`${tag}: the chosen category is in full view, clear of the strip's faded end`, inView.ok, JSON.stringify(inView));

      // 2. Sort on a PC: Glide Select, busy, then the results fade (160ms).
      if (w >= 1000) {
        await page.locator("[data-sort]").click(); await page.waitForTimeout(400);
        await page.locator('.gsel-menu .gsel-o[data-i="3"]').click(); await page.waitForTimeout(40);
        const busy = await page.evaluate(() => !!document.querySelector("[data-sort] .gsel-b .latt"));
        await page.waitForTimeout(400);
        const fade = await timing("[data-results]");
        ok(`${tag}: sort is a Glide Select; the loader takes the chevron's place, then the results fade in 160ms`, busy && fade.some(x => x.duration === 160) && /A/.test(await page.locator("[data-sort] .gsel-l").textContent()), JSON.stringify({ busy, fade }));
      }

      // 3. Product page: a size change cross-fades the photo in place; the add row glides.
      await page.goto(url + "#/p/ep01-a?s=EP01-A02"); await page.waitForTimeout(900);
      await page.evaluate(() => { document.querySelector("main").__keep = true; });
      const galClip = await page.evaluate(() => { const r = document.querySelector(".gal").getBoundingClientRect(); return { x: Math.max(0, r.left), y: Math.max(0, r.top), width: Math.min(r.width, innerWidth), height: Math.min(r.height, 420) }; });
      await page.locator('.psizes .chip[data-sku]:not([aria-pressed="true"])').first().click();
      await freeze(page, ".gal");
      const xf = await timing(".gal");
      const pframes = [];
      for (const ms of [0, 75, 150, 225, 300]) { await seek(page, ms); pframes.push({ label: `${ms} ms`, buf: await shot(galClip) }); }
      await finish(page); await page.waitForTimeout(200);
      const kept = await page.evaluate(() => ({ same: document.querySelector("main").__keep === true, ghost: !!document.querySelector(".gal-ghost"), hash: location.hash }));
      await strip(pframes, `size-${w}-${lang}.jpg`, `Product page size change at ${w}x${h} (${lang.toUpperCase()}): the new photo fades in over the old one (300ms), nothing else is redrawn`, w < 600 ? 220 : 300);
      ok(`${tag}: a size change cross-fades the photo in 300ms ease-out; the page is not redrawn`, xf.some(x => x.duration === 300 && /ease-out|0\.42?, 0, 0\.58/.test(x.easing)) && kept.same && !kept.ghost && /s=EP01-/.test(kept.hash) && !/EP01-A02/.test(kept.hash), JSON.stringify({ xf, kept }));
      // Scrolled away from the top of the product (the size chips still on screen), a size change
      // glides back up, never a snap. The chip is pressed where it is (a locator click would scroll).
      const spot = await page.evaluate(() => { const pdp = document.querySelector(".pdp").getBoundingClientRect().top + scrollY, chip = document.querySelector('.psizes .chip[data-sku]:not([aria-pressed="true"])'), ct = chip.getBoundingClientRect().top + scrollY; const y = Math.max(pdp + 160, ct - innerHeight * .6); return { y, ok: ct - y > 80 && ct - y < innerHeight - 80 }; });
      if (spot.ok) {
        await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), spot.y); await page.waitForTimeout(250);
        const y0 = await page.evaluate(() => scrollY);
        const cb = await page.locator('.psizes .chip[data-sku]:not([aria-pressed="true"])').first().boundingBox();
        if (touch) await page.touchscreen.tap(cb.x + cb.width / 2, cb.y + cb.height / 2); else await page.mouse.click(cb.x + cb.width / 2, cb.y + cb.height / 2);
        const ys = []; for (let i = 0; i < 6; i++) { await page.waitForTimeout(70); ys.push(await page.evaluate(() => Math.round(scrollY))); }
        await page.waitForTimeout(700);
        const y1 = await page.evaluate(() => scrollY);
        ok(`${tag}: scrolled down, a size change glides back up to the product (in steps, not a snap)`, y1 < y0 - 50 && new Set(ys).size >= 3, `${y0} → ${ys.join(",")} → ${Math.round(y1)}`);
      }
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300);
      const rowClip = await page.evaluate(() => { const r = document.querySelector(".pdp-add").getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: Math.min(r.width + 16, innerWidth), height: r.height + 16 }; });
      await page.evaluate(() => { document.querySelector(".pdp-add").__keep = true; });
      await page.locator(".pdp-add .pa-btn").click();
      await freeze(page, ".pdp-add");
      const glide = await timing(".pdp-add");
      const aframes = [];
      for (const ms of [0, 95, 190, 285, 380]) { await seek(page, ms); aframes.push({ label: `add ${ms} ms`, buf: await shot(rowClip) }); }
      await finish(page); await page.waitForTimeout(150);
      const row1 = await page.evaluate(() => { const r = document.querySelector(".pdp-add"); return { same: r.__keep === true, inCart: r.dataset.inCart, bin: r.dataset.bin, n: r.querySelector(".pa-cart").textContent }; });
      await page.locator(".pdp-add .pa-dec").click();
      await freeze(page, ".pdp-add");
      for (const ms of [0, 190, 380]) { await seek(page, ms); aframes.push({ label: `remove ${ms} ms`, buf: await shot(rowClip) }); }
      await finish(page); await page.waitForTimeout(150);
      const row2 = await page.evaluate(() => document.querySelector(".pdp-add").dataset.inCart);
      await strip(aframes, `pdp-add-${w}-${lang}.jpg`, `Product page add to cart at ${w}x${h} (${lang.toUpperCase()}): stepper and button widths glide together (380ms) into [ bin 1 + ] and View Cart, and back`, w < 600 ? 300 : 360);
      const widths = glide.filter(x => x.name === "width");
      ok(`${tag}: the add row's two widths glide together, 380ms cubic-bezier(0.32,0.72,0,1); labels cross-fade 200ms; the bin at 1; same row`, widths.length >= 2 && widths.every(x => x.duration === 380 && /0\.32, 0\.72, 0, 1/.test(x.easing)) && glide.some(x => x.name === "opacity" && x.duration === 200) && row1.same && row1.inCart === "true" && row1.bin === "true" && row1.n === "1" && row2 === "false", JSON.stringify({ widths: widths.length, row1, row2 }));

      // 4. Phone only: folds, the filter sheet, search, a cart line, Place Order.
      if (w < 600) {
        await page.locator('.acc > button[data-k="det"]').click();
        const fold = await timing("#ab-det");
        ok(`${tag}: a fold opens by height and opacity in 300ms ease-out (no pop)`, fold.some(x => x.name === "grid-template-rows" && x.duration === 300) && fold.some(x => x.name === "opacity" && x.duration === 300), JSON.stringify(fold));
        await page.goto(url + "#/shop"); await page.waitForTimeout(800);
        await page.locator(".stb .fbtn").click(); await page.waitForTimeout(40);
        const sheet = await timing(".ov");
        ok(`${tag}: Filter & Sort is the BottomSheet: 280ms cubic-bezier(0.32,0.72,0,1) over a 40% backdrop`, sheet.some(x => x.target === "sheet" && x.name === "transform" && x.duration === 280 && /0\.32, 0\.72, 0, 1/.test(x.easing)) && sheet.some(x => x.target === "scrim" && x.duration === 280) && await page.evaluate(() => getComputedStyle(document.querySelector(".scrim")).backgroundColor.includes("0.4")), JSON.stringify(sheet.map(x => [x.target, x.name, x.duration])));
        await page.waitForTimeout(500);
        await page.locator('.ov [data-rs="dcat"] .rs-i').nth(1).click(); await page.waitForTimeout(700);
        ok(`${tag}: the sheet's category is a Rubber Segment that keeps its place while the sheet updates`, await page.evaluate(() => +document.querySelector('.ov [data-rs="dcat"]').dataset.at === 1 && !!document.querySelector(".ov [data-dsort]")));
        await page.keyboard.press("Escape"); await page.waitForTimeout(500);
        await page.locator(".hsearch").click(); await page.waitForTimeout(400);
        await page.locator("[data-search]").type("o"); await page.waitForTimeout(20);
        const rowsAnim = await timing("[data-sres] .srow");
        ok(`${tag}: search results fade in place (380ms, 22ms apart), never pop in`, rowsAnim.length >= 2 && rowsAnim.every(x => x.duration === 380) && rowsAnim.map(x => x.delay).slice(0, 3).join() === "0,22,44", JSON.stringify(rowsAnim.slice(0, 4)));
        await page.keyboard.press("Escape"); await page.waitForTimeout(400);
        await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("jojo-mockup")); s.cart = [{ sku: "EP01-A02", qty: 1 }, { sku: "EP05-A03", qty: 2 }]; localStorage.setItem("jojo-mockup", JSON.stringify(s)); });
        await page.goto(url + "#/shop"); await page.reload(); await page.waitForTimeout(900);   // a new hash alone does not reload
        await page.locator(".dock [data-ov=cart]").click(); await page.waitForTimeout(1200);
        await page.locator('.drawer .line [data-act="qty"][data-d="-1"]').first().click(); await page.waitForTimeout(30);
        const fold2 = await timing(".drawer .line");
        await page.waitForTimeout(500);
        ok(`${tag}: a removed cart line folds away (220ms) instead of jumping`, fold2.some(x => x.duration === 220) && await page.locator(".drawer .line").count() === 1, JSON.stringify(fold2));
        await page.keyboard.press("Escape"); await page.waitForTimeout(500);
        await page.goto(url + "#/checkout/3"); await page.waitForTimeout(700);
        const btn = page.locator(".abar [data-act=conext]"), b0 = await btn.boundingBox();
        await btn.click(); await page.waitForTimeout(80);
        const ld = await page.evaluate(() => { const b = document.querySelector(".abar [data-act=conext]"), l = b.querySelector(".latt"), br = b.getBoundingClientRect(), lr = l?.getBoundingClientRect(); return l && { centred: Math.abs((lr.left + lr.right) / 2 - (br.left + br.right) / 2) < 1 && Math.abs((lr.top + lr.bottom) / 2 - (br.top + br.bottom) / 2) < 1, cycle: l.querySelector("i:not([data-hole])").getAnimations()[0]?.effect.getComputedTiming().duration, w: Math.round(br.width) }; });
        await page.waitForTimeout(1200);
        ok(`${tag}: Place Order shows the Lattice loader (864ms loop) centred in the button, which keeps its size; then Order Received`, ld && ld.centred && ld.cycle === 864 && ld.w === Math.round(b0.width) && /#\/order/.test(await page.evaluate(() => location.hash)), JSON.stringify(ld));
      }

      // 5. Home: the logo loop; on a PC the hero's View Product button and Shop By Need.
      await page.goto(url + "#/home"); await page.waitForTimeout(900);
      await page.evaluate(() => document.querySelector("[data-loop]").scrollIntoView({ block: "center", behavior: "instant" })); await page.waitForTimeout(800);
      const x = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".loop")).transform).m41);
      const xa = await x(); await page.waitForTimeout(1000); const xb = await x();
      const speed = Math.abs(((xb - xa) % 4000));
      let hoverStop = null;
      if (!touch) {
        const lb = await page.locator("[data-loop]").boundingBox();
        await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2); await page.waitForTimeout(1000);
        const h1 = await x(); await page.waitForTimeout(500); const h2 = await x();
        hoverStop = Math.abs(h2 - h1);
        await page.mouse.move(5, 5); await page.waitForTimeout(400);
      }
      const noButton = await page.evaluate(() => !document.querySelector(".logos button"));
      ok(`${tag}: the logo loop travels ~80px a second${touch ? "" : ", eases to a stop on hover"}; no playback button`, speed > 60 && speed < 100 && noButton && (touch || hoverStop < 2), JSON.stringify({ speed: Math.round(speed), hoverStop }));
      if (!touch) {
        await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await page.waitForTimeout(300);
        const sb = await page.locator(".stand-multix").boundingBox();
        await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2); await page.waitForTimeout(20);
        const cue = await timing(".stand-multix .stand-cue");
        const cueClip = { x: Math.max(0, sb.x + sb.width - 200), y: Math.max(0, sb.y - 70), width: 240, height: 120 };
        await freeze(page, ".stand-multix");
        const cframes = [];
        for (const ms of [0, 85, 170, 255, 340]) { await seek(page, ms); cframes.push({ label: `${ms} ms`, buf: await shot(cueClip) }); }
        await finish(page);
        await strip(cframes, `hero-cue-${w}-${lang}.jpg`, `PC hero at ${w}x${h} (${lang.toUpperCase()}): the round button grows into View Product on hover (340ms ease-in-out)`, 0);
        ok(`${tag}: on a PC the bottle's round button grows into View Product (clip-path 340ms ease-in-out)`, cue.some(x => x.name === "clip-path" && x.duration === 340 && /ease-in-out|0\.42, 0, 0\.58, 1/.test(x.easing)), JSON.stringify(cue));
        await page.mouse.move(5, 5);
        // Shop By Need: the live pinned slides.
        await page.evaluate(() => document.querySelector("[data-npc]").scrollIntoView({ block: "start", behavior: "instant" })); await page.waitForTimeout(300);
        const pin = await page.evaluate(() => ({ pin: document.querySelector("[data-npc]").dataset.pin, phoneRow: getComputedStyle(document.querySelector(".needs-sec")).display }));
        const nframes = [];
        const sec = await page.evaluate(() => { const s = document.querySelector("[data-npc]"); return { top: s.getBoundingClientRect().top + scrollY, dist: s.offsetHeight - s.firstElementChild.offsetHeight }; });
        const actives = [];
        for (const f of [0, .12, .26, .5, .75, 1]) {
          await page.evaluate(([t, d, f]) => scrollTo({ top: t - (innerWidth >= 1000 ? 124 : 64) + d * f, behavior: "instant" }), [sec.top, sec.dist, f]); await page.waitForTimeout(60);
          if (f === .26) { await freeze(page, "[data-npc]"); for (const ms of [0, 140, 320, 640]) { await seek(page, ms); nframes.push({ label: `step 2, ${ms} ms`, buf: await page.screenshot({ scale: "css" }) }); } await finish(page); }
          await page.waitForTimeout(700);
          actives.push(await page.evaluate(() => [...document.querySelectorAll(".np-slide")].findIndex(s => s.getAttribute("aria-hidden") === "false")));
          if (f === 0 || f === 1) nframes.push({ label: `at ${f * 100}%`, buf: await page.screenshot({ scale: "css" }) });
        }
        const npT = await page.evaluate(() => { const s = document.querySelector('.np-slide[aria-hidden="false"] .np-copy'); return getComputedStyle(s).transitionDuration + " | " + getComputedStyle(s).transitionTimingFunction; });
        await strip(nframes, `needs-pc-${w}-${lang}.jpg`, `Shop By Need on a PC at ${w}x${h} (${lang.toUpperCase()}): the live scroll-driven slides; the section holds while scrolling moves through the needs`, 360);
        ok(`${tag}: Shop By Need on a PC is the pinned, scroll-driven set of slides (the phone row is hidden); scrolling steps through every need`, pin.pin === "true" && pin.phoneRow === "none" && actives.join() === "0,0,1,2,3,4" && /0\.64s/.test(npT), JSON.stringify({ pin, actives, npT }));
      } else {
        const pc = await page.evaluate(() => ({ npc: getComputedStyle(document.querySelector("[data-npc]")).display, row: getComputedStyle(document.querySelector(".needs-sec")).display, cue: getComputedStyle(document.querySelector(".stand-cue")).display }));
        ok(`${tag}: phones and tablets keep the Shop By Need swipe row and have no button on the bottles`, pc.npc === "none" && pc.row !== "none" && pc.cue === "none", JSON.stringify(pc));
      }
      ok(`${tag}: no page errors (audit)`, errors.length === 0, errors.join("; "));
      await ctx.close();
    }
  }
}

await browser.close();
for (const r of results) console.log(r.join("  "));
console.log(`${results.filter(r => r[0] === "PASS").length}/${results.length} passed. Frames: ${out}`);
