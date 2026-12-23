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
 * qty    - the card quantity pill opening and closing (AddToCartControl's timing), 360/390/820/1440.
 * gsel   - Glide Select (products per page): corner opening, gliding highlight, closing, placement.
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
  // The card quantity pill = AddToCartControl's CardStepper: width 300ms cubic-bezier(.34,1.45,.64,1),
  // the plus fades out in 200ms, the stepper fades in 200ms after 100ms; its right edge stays put.
  for (const [w, h, cls, dens, where] of [[360, 800, "phone", 3, "3 per row, on the photo"], [390, 844, "phone", 2, "2 per row, on the photo"], [820, 1180, "tablet", 3, "tablet, price row"], [1440, 900, "laptop", 4, "laptop, price row"]]) {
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
      const geo = () => page.evaluate(() => { const q = window.__q, r = q.getBoundingClientRect(), c = window.__c.getBoundingClientRect(); return { w: +r.width.toFixed(1), right: +r.right.toFixed(1), card: [c.left, c.top, c.width, c.height].map(v => Math.round(v)).join(","), inner: +(+getComputedStyle(q.querySelector(".qs-in")).opacity).toFixed(2), plus: +(+getComputedStyle(q.querySelector(".qs-add")).opacity).toFixed(2) }; });
      const clip = await page.evaluate(() => { const r = window.__c.getBoundingClientRect(); return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: Math.min(innerWidth - Math.max(0, r.left - 8), r.width + 16), height: r.height + 16 }; });
      const press = async part => { const b = await page.evaluate(s => { const r = window.__q.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, part); if (touch) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y); };
      const g0 = await geo();
      // Open.
      await press(".qs-add");
      const pop = await page.evaluate(() => !!document.querySelector("[data-badge].pop"));
      await freeze(page, CARD);
      const timing = await page.evaluate(() => window.__q.getAnimations({ subtree: true }).map(a => { const t = a.effect.getComputedTiming(); return { el: (a.effect.target.className.baseVal ?? a.effect.target.className).split(" ")[0] + (a.effect.pseudoElement || ""), prop: a.transitionProperty, duration: t.duration, delay: t.delay, easing: t.easing }; }));
      const tw = timing.find(x => x.el === "qs" && x.prop === "width"), ti = timing.find(x => x.el === "qs-in" && x.prop === "opacity"), tp = timing.find(x => x.el === "qs-add" && x.prop === "opacity");
      const frames = [], gs = [];
      for (const ms of [0, 50, 100, 150, 200, 250, 300, 450]) { await seek(page, ms); gs.push({ ms, ...(await geo()) }); frames.push({ label: `open ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(80);
      const g1 = await geo();
      // Close: the bin at quantity 1.
      await press(".qs-dec");
      await freeze(page, CARD);
      const cs = [];
      for (const ms of [0, 50, 100, 150, 200, 300]) { await seek(page, ms); cs.push({ ms, ...(await geo()) }); frames.push({ label: `close ${ms} ms`, buf: await page.screenshot({ scale: "css", clip }) }); }
      await finish(page); await page.waitForTimeout(80);
      const g2 = await geo();
      await strip(frames, `qty-${w}-${lang}.jpg`, `Quantity pill at ${w}x${h} (${lang.toUpperCase()}, ${where}): the plus springs open leftwards into [ bin 1 + ] (300ms, contents from 100ms), then the bin closes it`, w < 600 ? 150 : 220);
      const tag = `${w} ${lang.toUpperCase()}`;
      ok(`${tag}: width 300ms cubic-bezier(0.34,1.45,0.64,1); plus fades 200ms; stepper fades 200ms after 100ms`, tw?.duration === 300 && /0\.34, 1\.45, 0\.64, 1/.test(tw?.easing) && tp?.duration === 200 && ti?.duration === 200 && ti?.delay === 100, JSON.stringify({ tw, tp, ti }));
      const all = [...gs, ...cs];
      ok(`${tag}: right edge stays put while the width animates; the card never moves or resizes`, all.every(g => Math.abs(g.right - g0.right) <= .5 && g.card === g0.card), all.map(g => `${g.ms}:${g.w}@${g.right}`).join(" "));
      ok(`${tag}: springs past its open width, then settles (opening); back to the round plus at zero`, Math.max(...gs.map(g => g.w)) > g1.w + 1 && g1.w > g0.w && g2.w === g0.w, `open ${g1.w}, widest ${Math.max(...gs.map(g => g.w))}, closed ${g2.w}`);
      ok(`${tag}: the stepper stays hidden for the first 100ms, then shows; the plus is gone`, gs.filter(g => g.ms <= 100).every(g => g.inner === 0) && gs.at(-1).inner === 1 && gs.at(-1).plus === 0 && cs.at(-1).inner === 0 && cs.at(-1).plus === 1, gs.map(g => `${g.ms}:${g.inner}`).join(" "));
      ok(`${tag}: the cart badge pulses on add`, pop);
      // Reduced motion: instant (no transition), already at its open width.
      await page.evaluate(() => window.postMessage({ jojo: "cmd", reduce: true }, "*")); await page.waitForTimeout(400);
      await page.evaluate(s => { const c = document.querySelectorAll(s)[1]; c.scrollIntoView({ block: "center", behavior: "instant" }); window.__q = c.querySelector(".qs"); window.__c = c; }, CARD);
      await page.waitForTimeout(150);
      await press(".qs-add");
      const rm = await page.evaluate(() => ({ running: window.__q.getAnimations({ subtree: true }).length, w: Math.round(window.__q.getBoundingClientRect().width), open: window.__q.dataset.open }));
      ok(`${tag}: reduced motion opens it instantly`, rm.running === 0 && rm.open === "true" && rm.w > 44, JSON.stringify(rm));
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

await browser.close();
for (const r of results) console.log(r.join("  "));
console.log(`${results.filter(r => r[0] === "PASS").length}/${results.length} passed. Frames: ${out}`);
