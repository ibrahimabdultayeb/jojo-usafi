/**
 * Drives the viewer like the owner would (desktop browser, mouse) and the
 * prototype like a shopper would, and asserts the important behaviours.
 *
 *   node docs/design/mobile-redesign/tools/check-viewer.mjs [outDir]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const index = pathToFileURL(path.resolve(here, "../index.html")).href;
const out = process.argv[2] || path.join(os.tmpdir(), "jojo-mock");
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, detail = "") => { results.push([pass ? "PASS" : "FAIL", name, detail]); };

const browser = await chromium.launch();

// 1. Viewer (desktop)
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  await page.goto(index);
  await page.waitForTimeout(1200);
  const appFrame = () => page.frames().find(f => f.url().includes("?app"));
  await page.screenshot({ path: path.join(out, "viewer-1-home.jpg"), type: "jpeg", quality: 70 });
  await page.click("[data-screen=shop]"); await page.waitForTimeout(700);
  const shopTitle = await appFrame().locator("h1").first().textContent();
  ok("Screen list opens Shop in the frame", /All Products/.test(shopTitle), shopTitle);
  await page.click("[data-k=v][data-v=both]"); await page.waitForTimeout(600);
  const nowImg = await page.locator(".v-now img").first().evaluate(i => i.complete && i.naturalWidth > 0).catch(() => false);
  ok("Side by side shows today's site", nowImg);
  await page.screenshot({ path: path.join(out, "viewer-2-both-shop.jpg"), type: "jpeg", quality: 70 });
  await page.click("[data-k=l][data-v=sw]"); await page.waitForTimeout(700);
  const sw = await appFrame().locator("h1").first().textContent();
  ok("Language switch reaches the frame", /Bidhaa Zote/.test(sw), sw);
  await page.click("[data-k=d][data-v='1180x820']"); await page.waitForTimeout(900);
  const w = await appFrame().evaluate(() => innerWidth);
  ok("Device switch resizes the frame without reloading", w === 1180, `innerWidth ${w}`);
  await page.screenshot({ path: path.join(out, "viewer-3-both-1180-sw.jpg"), type: "jpeg", quality: 70 });
  await page.click("[data-k=d][data-v='1440x900']"); await page.waitForTimeout(900);
  const lap = await appFrame().evaluate(() => ({ w: innerWidth, cols: getComputedStyle(document.querySelector("[data-grid]")).gridTemplateColumns.split(" ").length, range: document.querySelector(".ptools .range")?.textContent.trim() }));
  ok("Laptop 1440x900 shows the shop with 4 per row and the paging bar", lap.w === 1440 && lap.cols === 4 && /1–12/.test(lap.range), JSON.stringify(lap));
  ok("Laptop 'Now' says there is no laptop capture instead of a stand-in", /not captured at laptop size/.test(await page.locator("[data-now]").textContent()));
  await page.screenshot({ path: path.join(out, "viewer-3b-laptop-shop.jpg"), type: "jpeg", quality: 70 });
  await page.click("[data-k=v][data-v=new]"); await page.click("[data-k=l][data-v=en]"); await page.click("[data-k=d][data-v='390x844']");
  await page.click("[data-screen=home]"); await page.waitForTimeout(700);
  const hero = await appFrame().evaluate(() => ({ circles: document.querySelectorAll(".cue").length, button: !!document.querySelector(".hero .btn-hero.btn-p"), tags: document.querySelectorAll(".hero .ptag").length, tilePhotos: document.querySelectorAll(".tile img").length, patterns: document.querySelectorAll(".tile .tmotif").length }));
  ok("Hero: no arrow circles, a solid blue Shop All Products button, three price tags (A)", hero.circles === 0 && hero.button && hero.tags === 3, JSON.stringify(hero));
  ok("Category tiles: no product photos, a line pattern on each of the six", hero.tilePhotos === 0 && hero.patterns === 6, JSON.stringify(hero));
  await page.click("[data-k=top][data-v=b]"); await page.waitForTimeout(700);
  ok("Home version B shows the stand strip (and the same hero, without the price tags)", await appFrame().locator(".stand-strip").count() === 1 && await appFrame().locator(".hero .ptag").count() === 0 && await appFrame().locator(".hero .btn-hero").count() === 1);
  await page.click("[data-k=top][data-v=a]"); await page.waitForTimeout(500);
  await page.click("[data-screen=drawer]"); await page.waitForTimeout(900);
  ok("Cart drawer screen opens the drawer", await appFrame().locator(".ov.open [role=dialog]").count() === 1);
  await page.screenshot({ path: path.join(out, "viewer-4-drawer.jpg"), type: "jpeg", quality: 70 });
  ok("No page errors in the viewer", errors.length === 0, errors.join("; "));
  await page.close();
}

// 2. Prototype as a shopper (phone, touch)
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
  await ctx.addInitScript(() => localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })));
  const page = await ctx.newPage();
  const errors = []; page.on("pageerror", e => errors.push(String(e)));
  await page.goto(index + "?app#/shop");
  await page.waitForTimeout(800);
  const CARD = ".grid[data-grid] > .pc", PRICE = ".pc-amt > .price:not(.pc-w)";
  const card = page.locator(CARD).first();
  const before = await card.locator(PRICE).textContent();
  await card.locator(".chip[aria-pressed=false]").first().tap(); await page.waitForTimeout(300);
  const after = await page.locator(CARD).first().locator(PRICE).textContent();
  ok("Two per row on a phone: two short sizes are chips; choosing one changes the card's price", before !== after, `${before} → ${after}`);
  const box0 = await page.locator(CARD).first().boundingBox();
  await page.locator(CARD).first().locator(".qs-add").tap(); await page.waitForTimeout(500);
  const badge = await page.locator(".dock [data-badge]").textContent();
  const pill = await page.locator(CARD).first().evaluate(c => ({ open: c.querySelector(".qs").dataset.open, n: c.querySelector(".qs [data-n]").textContent, tag: c.querySelector(".pc-tag").textContent }));
  const box1 = await page.locator(CARD).first().boundingBox();
  ok("Add updates the cart badge and turns the card's bar into [ bin 1 + ] in place (no \"In Cart\" note, the card keeps its size)", badge.trim() === "1" && pill.open === "true" && pill.n === "1" && !/In Cart/.test(pill.tag) && box0.height === box1.height, `badge ${badge}, ${JSON.stringify(pill)}, card ${box0.height} → ${box1.height}`);
  const shown = await page.evaluate(() => document.body.innerText + [...document.querySelectorAll("[aria-label]")].map(e => e.getAttribute("aria-label")).join(" "));
  ok("Prices are written TZS, never TSh", /TZS/.test(shown) && !/TSh/.test(shown));
  // Phones (Lead, 23 Dec, cd405bdb): one control row and no small top pager; the page switcher
  // is below the products only; no group headings inside the grid.
  // The range in words ("1–12 of 48"); the "/" of the narrow-phone form is left out.
  const range = () => page.evaluate(() => { const c = document.querySelector(".ptools .range").cloneNode(true); c.querySelector(".r-slash")?.remove(); return c.textContent.replace(/\s+/g, " ").trim(); });
  const tools = await page.evaluate(() => {
    const shown = [...document.querySelectorAll(".ptools > *")].filter(e => getComputedStyle(e).display !== "none").map(e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; });
    return { topPager: getComputedStyle(document.querySelector(".pmini")).display, rowSpread: Math.round(Math.max(...shown) - Math.min(...shown)), numbers: document.querySelectorAll(".pager .pg-nums button").length, headings: document.querySelectorAll(".grid .gsplit").length };
  });
  ok("Phone Shop: 1–12 of 48, the controls on one row, no top pager, the pager below the products, no group headings",
    (await range()) === "1–12 of 48" && tools.topPager === "none" && tools.rowSpread <= 2 && tools.numbers === 4 && tools.headings === 0, JSON.stringify(tools));
  const pagerStep = async d => { const b = page.locator(`.pager [data-step='${d}']`); await b.scrollIntoViewIfNeeded(); await b.tap(); await page.waitForTimeout(900); };
  await pagerStep(1);
  const toolsTop = await page.evaluate(() => Math.round(document.querySelector(".ptools").getBoundingClientRect().top));
  ok("Next below the products reads 13–24 of 48 and brings the top of the results into view", (await range()) === "13–24 of 48" && toolsTop >= 0 && toolsTop < 300, `${await range()}, controls at ${toolsTop}px`);
  await pagerStep(-1);
  ok("Previous returns to 1–12 of 48", (await range()) === "1–12 of 48", await range());
  await page.locator(".ptools [data-act=dens][data-n='3']").tap(); await page.waitForTimeout(700);
  const compact = await page.evaluate(s => {
    const c = document.querySelector(s), photo = c.querySelector(".pc-photo").getBoundingClientRect(), body = c.querySelector(".pc-body"), bar = body.lastElementChild, br = bar.getBoundingClientRect();
    const pick = c.querySelector(".pc-det .gsel-t"), pr = pick?.getBoundingClientRect(), rg = document.createRange();
    rg.selectNodeContents(c.querySelector(".pc-amt > .price:not(.pc-w)")); const price = rg.getBoundingClientRect();
    return { w: Math.round(c.getBoundingClientRect().width), button: !!pr?.width && pr.width >= 44, chipsHidden: !c.querySelector(".pc-det .sizes") || getComputedStyle(c.querySelector(".pc-det .sizes")).visibility === "hidden",
      oneRow: !!pr && price.top >= pr.top && price.bottom <= pr.bottom && price.left - pr.right >= 3.5, gap: pr && +(price.left - pr.right).toFixed(1), barLast: bar.matches(".qs") && br.top >= photo.bottom && Math.round(br.height) === 44, photoClear: [...body.querySelectorAll("*")].every(e => e.getBoundingClientRect().bottom <= photo.bottom + .5 || e.getBoundingClientRect().top >= photo.bottom - .5) };
  }, CARD);
  ok("Three per row on a phone: the photo clear, one size button beside the price, the full-width bar last", compact.w < 132 && compact.button && compact.chipsHidden && compact.oneRow && compact.barLast && compact.photoClear, JSON.stringify(compact));
  // The size button opens Glide Select; choosing a size changes the price, its label and what the bar adds.
  const c3 = page.locator(CARD).first(), p0 = await c3.locator(PRICE).textContent();
  await c3.locator(".gsel-t").tap(); await page.waitForTimeout(400);
  const menu = await page.evaluate(() => { const m = document.querySelector(".gsel-menu"); return m && { rows: [...m.querySelectorAll(".gsel-o")].map(o => o.textContent.trim()), w: Math.round(m.getBoundingClientRect().width) }; });
  await page.locator('.gsel-menu .gsel-o[aria-selected="false"]').first().tap(); await page.waitForTimeout(500);
  const after3 = await page.evaluate(s => { const c = document.querySelector(s); return { price: c.querySelector(".pc-amt > .price:not(.pc-w)").textContent, label: c.querySelector(".gsel-l").textContent, sku: c.dataset.sku, bar: c.querySelector(".qs").dataset.qs, menus: document.querySelectorAll(".gsel-menu").length, focus: !!document.activeElement?.matches(".pc .gsel-t") }; }, CARD);
  ok("The size button opens Glide Select (the family's sizes, 186px wide); choosing one changes the price, the label and what the bar adds; focus stays on the button",
    !!menu && menu.rows.length >= 2 && menu.w >= 186 && after3.price !== p0 && after3.bar === after3.sku && menu.rows.some(r => r.startsWith(after3.label)) && after3.menus === 0 && after3.focus, JSON.stringify({ menu, p0, after3 }));
  await page.locator(".ptools [data-act=dens][data-n='2']").tap(); await page.waitForTimeout(700);
  // Below 360px there is no three-per-row choice.
  await page.setViewportSize({ width: 340, height: 740 }); await page.waitForTimeout(500);
  const narrow = await page.evaluate(() => [...document.querySelectorAll(".ptools [data-act=dens]")].map(b => b.dataset.n).join(","));
  ok("Below 360px the per-row choice is 1 or 2 only", narrow === "1,2", narrow);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  // A sold-out size, chosen with a chip and with the size button (whose menu tags it Sold Out).
  // The first card whose chips include a sold-out size may be on a later page.
  const chipOut = () => page.evaluate(s => [...document.querySelectorAll(s)].find(c => c.querySelector(".chip.out") && c.querySelector(".pc-det").dataset.fit !== "pick")?.dataset.card, CARD);
  for (let p = 2; p <= 4 && !(await chipOut()); p++) { await page.evaluate(n => document.querySelector(`.pager [data-p="${n}"]`)?.click(), p); await page.waitForTimeout(900); }
  const outFam = await chipOut();
  await page.locator(`${CARD}[data-card="${outFam}"] .chip.out`).tap(); await page.waitForTimeout(400);
  const outPc = page.locator(`${CARD}[data-card="${outFam}"]`);
  const outChip = await outPc.locator(".qs-add").isDisabled() && /Sold Out/.test(await outPc.locator(".pc-tag").textContent()) && await outPc.locator(".qs").evaluate(q => getComputedStyle(q, "::before").backgroundColor !== getComputedStyle(document.querySelector(".qs[data-open=false]:not(:has(:disabled))"), "::before").backgroundColor);
  await page.evaluate(() => document.querySelector('.pager [data-p="1"]')?.click()); await page.waitForTimeout(900);
  const ozone = page.locator(`${CARD}[data-card="ep05-a"]`);
  await ozone.locator(".gsel-t").scrollIntoViewIfNeeded(); await ozone.locator(".gsel-t").tap(); await page.waitForTimeout(400);
  const tagged = await page.locator(".gsel-menu .gsel-o", { has: page.locator(".gsel-tag") }).first().textContent();
  await page.locator(".gsel-menu .gsel-o", { has: page.locator(".gsel-tag") }).first().tap(); await page.waitForTimeout(500);
  const outPick = await ozone.locator(".qs-add").isDisabled() && /Sold Out/.test(await ozone.locator(".pc-tag").textContent()) && /5LT/.test(await ozone.locator(".gsel-l").textContent());
  ok("A sold-out size (by chip, and from the size button's menu, where it is tagged Sold Out): the bar is grey and disabled, and the tag beside the pack says Sold Out", outChip && outPick && /Sold Out/.test(tagged), JSON.stringify({ outFam, outChip, tagged, outPick }));
  await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(300);
  const y0 = await page.evaluate(() => scrollY);
  await page.locator(".dock button[data-ov=menu]").tap(); await page.waitForTimeout(500);
  await page.waitForTimeout(500); // the drawer finishes arriving at 810ms (180ms delay + 630ms)
  const dr = await page.evaluate(() => { const r = document.querySelector(".ov .drawer").getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height), vw: innerWidth, vh: innerHeight }; });
  ok("Menu is a side drawer from the right with a dimmed sliver of page", dr.right === dr.vw && dr.left >= 40 && dr.left <= 64 && dr.h === dr.vh, JSON.stringify(dr));
  await page.mouse.wheel(0, 600); await page.waitForTimeout(200);
  const y1 = await page.evaluate(() => scrollY);
  ok("The page behind a pop-up never scrolls", y0 === y1, `${y0} → ${y1}`);
  await page.touchscreen.tap(20, 420); await page.waitForTimeout(650);
  ok("Tapping the dimmed sliver closes the menu", await page.locator(".ov [role=dialog]").count() === 0);
  await page.locator(".dock button[data-ov=cart]").tap(); await page.waitForTimeout(500);
  ok("Cart drawer lists the added product", await page.locator(".ov .drawer .line").count() === 1);
  await page.keyboard.press("Escape"); await page.waitForTimeout(600);
  await page.locator(".hsearch").tap(); await page.waitForTimeout(400);
  await page.locator("[data-search]").fill("ozone"); await page.waitForTimeout(300);
  const results = await page.locator(".srow").count();
  ok("Search shows live results", results >= 3, `${results} rows`);
  await page.keyboard.press("Enter"); await page.waitForTimeout(600);
  ok("Enter opens the results in the shop", /Results For/.test(await page.locator("h1").first().textContent()));
  await page.goto(index + "?app#/p/ep01-a?s=EP01-A02"); await page.waitForTimeout(600);
  await page.evaluate(() => scrollTo(0, 900)); await page.waitForTimeout(500);
  ok("Product bar appears once Add To Cart scrolls away", await page.locator(".pbar.show").count() === 1);
  await page.goto(index + "?app#/checkout/1"); await page.waitForTimeout(500);
  await page.locator(".abar [data-act=conext]").tap(); await page.waitForTimeout(400);
  ok("Checkout checks the phone on step 1, message under the field", await page.locator(".fld.err .msg").count() >= 1);
  await page.locator("#f-name").fill("Asha Juma"); await page.locator("#f-phone").fill("0712 884 210");
  await page.locator(".abar [data-act=conext]").tap(); await page.waitForTimeout(500);
  await page.locator("[data-act=zone]").first().tap(); await page.locator("#f-directions").fill("Mikocheni B");
  await page.locator(".abar [data-act=conext]").tap(); await page.waitForTimeout(500);
  // Place Order shows the Lattice loader while the order is sent (about 0.9s), then Order Received.
  await page.locator(".abar [data-act=conext]").tap(); await page.waitForTimeout(150);
  const placing = await page.evaluate(() => !!document.querySelector(".abar [data-act=conext][data-pending] .latt"));
  await page.waitForTimeout(1300);
  ok("Place Order shows the loader, then Order Received with the phone number", placing && /#\/order/.test(await page.evaluate(() => location.hash)) && /0712 884 210/.test(await page.locator("main").textContent()), `loader ${placing}, ${await page.evaluate(() => location.hash)}`);
  ok("No page errors in the prototype", errors.length === 0, errors.join("; "));
  await ctx.close();
}

// 3. The quantity bar (owner, 23 Dec; CardStepper, brain/ANIMATIONS.md). In every place: tap the
// plus, then the plus again, the minus and the bin. The same bar turns into [ bin 1 + ], [ − 2 + ]
// and back (never re-rendered) without changing its size or place; the card or row never moves or
// changes size; the badge follows; no "In Cart" note appears. Cards use it full width as their
// last row; search, Surfex and the Version B stand use the 120px bar.
{
  const places = [
    [390, "en", "#/shop", { dens: { phone: 2 } }, "a", ".grid[data-grid] > .pc", "Shop, 2 per row, 390"],
    [360, "sw", "#/shop", { dens: { phone: 3 } }, "a", ".grid[data-grid] > .pc", "Shop, 3 per row, 360"],
    [360, "en", "#/shop", { dens: { phone: 1 } }, "a", ".grid[data-grid] > .pc", "Shop, 1 per row, 360"],
    [390, "sw", "#/shop", { dens: { phone: 1 } }, "a", ".grid[data-grid] > .pc", "Shop, 1 per row, 390"],
    [820, "en", "#/shop", { dens: { tablet: 4 } }, "a", ".grid[data-grid] > .pc", "Tablet shop, 4 per row"],
    [820, "sw", "#/shop", {}, "a", ".grid[data-grid] > .pc", "Tablet shop, 3 per row"],
    [1440, "en", "#/shop", {}, "a", ".grid[data-grid] > .pc", "Laptop shop, 4 per row"],
    [1440, "sw", "#/shop", { dens: { laptop: 5 } }, "a", ".grid[data-grid] > .pc", "Laptop shop, 5 per row"],
    [390, "en", "#/home", {}, "a", "section[aria-labelledby=shelf-t] .rail .pc", "Home shelf"],
    [390, "sw", "#/home", {}, "a", ".sxrow", "Surfex row"],
    [390, "en", "#/home", {}, "b", ".stand-strip .mini", "Version B stand"],
    [1440, "sw", "#/home", {}, "b", ".stand-strip .mini", "Version B stand, laptop"],
    [390, "en", "#/p/ep01-a?s=EP01-A02", {}, "a", ".rail .pc", "Product page, Goes Well With"],
    [390, "sw", "#/home", {}, "a", "search", "Search suggestions (Popular)"],
    [390, "en", "#/home", {}, "a", "search:ozone", "Search results"],
  ];
  for (const [w, lang, hash, view, top, where, label] of places) {
    const touch = w < 1280;
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, ...(touch ? { isMobile: true, hasTouch: true, userAgent: devices[w < 600 ? "iPhone 14 Pro" : "iPad Pro 11"].userAgent } : {}) });
    await ctx.addInitScript(([l, v, tp]) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: l, cart: [], top: tp, reduce: false, view: { per: 12, dens: {}, ...v } })); sessionStorage.setItem("seeded", "1"); } }, [lang, view, top]);
    const page = await ctx.newPage();
    const errors = []; page.on("pageerror", e => errors.push(String(e)));
    await page.goto(index + "?app" + hash); await page.waitForTimeout(800);
    let sel = where;
    if (where.startsWith("search")) {
      await page.locator(touch && w < 600 ? ".hsearch" : ".hdr .hsearch").first().click(); await page.waitForTimeout(500);
      const q = where.split(":")[1]; if (q) { await page.locator("[data-search]").fill(q); await page.waitForTimeout(400); }
      sel = ".srow";
    }
    await page.evaluate(s => { const p = document.querySelector(s); p.scrollIntoView({ block: "center", behavior: "instant" }); window.__place = p; window.__pill = p.querySelector(".qs"); p.__keep = window.__pill.__keep = true; }, sel);
    await page.waitForTimeout(250);
    const state = () => page.evaluate(() => {
      const q = window.__pill, p = window.__place, r = p.getBoundingClientRect(), qr = q.getBoundingClientRect();
      // A card's bar must be its last row and span its inner width.
      const body = q.closest(".pc-body"), bs = body && getComputedStyle(body), br = body?.getBoundingClientRect();
      const full = !body || (body.lastElementChild === q && Math.abs(qr.left - br.left - parseFloat(bs.paddingLeft)) < .6 && Math.abs(br.right - parseFloat(bs.paddingRight) - qr.right) < .6);
      return { same: document.contains(q) && q.__keep === true && document.contains(p) && p.__keep === true, open: q.dataset.open === "true", n: q.querySelector("[data-n]").textContent, icon: q.querySelector(".qs-dec").dataset.icon,
        w: Math.round(qr.width), right: Math.round(qr.right), bar: [qr.left - r.left, qr.top - r.top, qr.width, qr.height].map(Math.round).join(","), full, place: [r.left, r.top, r.width, r.height].map(Math.round).join(","),
        // What is in the cart, and the cart badge wherever the page shows one (the product page has none).
        cart: String(JSON.parse(localStorage.getItem("jojo-mockup")).cart.reduce((n, l) => n + l.qty, 0)),
        badge: [...document.querySelectorAll("[data-badge]")].some(b => b.parentElement.getBoundingClientRect().width) ? [...document.querySelectorAll("[data-badge]")].find(b => !b.hidden && b.getBoundingClientRect().width)?.textContent.trim() || "0" : null, note: p.querySelector(".note")?.textContent || "" };
    });
    const tap = async part => {
      const b = await page.evaluate(s => { const r = window.__pill.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, part);
      if (touch) await page.touchscreen.tap(b.x, b.y); else await page.mouse.click(b.x, b.y);
      await page.waitForTimeout(450);
      return state();
    };
    const s0 = await state();
    // The plus: first the whole closed bar, then the open bar's plus button (the count and the plus).
    const s1 = await tap(".qs-add"), s2 = await tap(".qs-add"), s3 = await tap(".qs-dec"), s4 = await tap(".qs-dec");
    const steps = [s0, s1, s2, s3, s4];
    const pass = !s0.open && s1.open && s1.n === "1" && s1.icon === "trash" && s1.cart === "1"
      && s2.n === "2" && s2.icon === "minus" && s2.cart === "2" && s3.n === "1" && s3.icon === "trash" && !s4.open && s4.cart === "0"
      && steps.every(s => s.same && s.full && s.place === s0.place && s.bar === s0.bar && !/In Cart|Kikapuni/.test(s.note) && (s.badge === null || s.badge === s.cart));
    ok(`Quantity bar: ${label} (${w} ${lang.toUpperCase()}, ${s0.w}px${s0.full && /pc/.test(where) ? ", full width, last row" : ""})`, pass && errors.length === 0, `${steps.map(s => `${s.open ? "open" : "closed"} ${s.n}${s.icon === "trash" ? "bin" : "−"} bar ${s.bar} cart ${s.cart} badge ${s.badge ?? "-"}${s.same ? "" : " REPLACED"}${s.full ? "" : " NOT FULL WIDTH"}`).join(" → ")}${errors.length ? " errors: " + errors.join("; ") : ""}`);
    await ctx.close();
  }
  // Stock: "Only N left" stays, + stops at the stock, and a sold-out size cannot be added.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices["iPhone 14 Pro"].userAgent });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("jojo-mockup", JSON.stringify({ lang: "en", cart: [], top: "a", reduce: false })); sessionStorage.setItem("seeded", "1"); } });
  const page = await ctx.newPage();
  await page.goto(index + "?app#/shop"); await page.waitForTimeout(800);
  const low = await page.evaluate(async () => {
    const c = [...document.querySelectorAll(".grid[data-grid] > .pc")].find(x => x.querySelector('.pc-tag[data-note="low"]')); if (!c) return null;
    const q = c.querySelector(".qs"), note = c.querySelector(".pc-tag").textContent, n = +note.match(/\d+/)[0];
    for (let i = 0; i < n + 2; i++) if (!q.querySelector(".qs-add").disabled) q.querySelector(".qs-add").click();
    return { note, after: c.querySelector(".pc-tag").textContent, n, qty: q.querySelector("[data-n]").textContent, plusOff: q.querySelector(".qs-add").disabled, open: q.dataset.open };
  });
  ok('Quantity bar: "Only N left" stays beside the pack, and + stops at the stock', low && low.after === low.note && +low.qty === low.n && low.plusOff && low.open === "true", JSON.stringify(low));
  await ctx.close();
}
await browser.close();
for (const r of results) console.log(r.join("  "));
console.log(`${results.filter(r => r[0] === "PASS").length}/${results.length} passed`);
