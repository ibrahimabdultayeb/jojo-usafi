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
  const card = page.locator(".pc").first();
  const before = await card.locator(".pr .price").textContent();
  await card.locator(".chip").first().tap(); await page.waitForTimeout(300);
  const after = await page.locator(".pc").first().locator(".pr .price").textContent();
  ok("Choosing a size on a card changes its price", before !== after, `${before} → ${after}`);
  await page.locator(".pc").first().locator("[data-act=add]").tap(); await page.waitForTimeout(400);
  const badge = await page.locator(".dock [data-badge]").textContent();
  const note = await page.locator(".pc").first().locator(".note").textContent();
  ok("Add updates the cart badge and the card", badge.trim() === "1" && /In Cart/.test(note), `badge ${badge}, note ${note}`);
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
  const compact = await page.evaluate(() => {
    const c = document.querySelector(".pc"), photo = c.querySelector(".pc-photo").getBoundingClientRect(), add = c.querySelector("[data-act=add]").getBoundingClientRect();
    return { w: Math.round(c.getBoundingClientRect().width), sizeLine: getComputedStyle(c.querySelector(".psz")).display,
      plusOnPhoto: add.top >= photo.top && add.bottom <= photo.bottom + .5 && add.right <= photo.right + .5 && Math.abs(add.width - add.height) < .5 };
  });
  ok("Three per row on a phone: the compact card with its size line and a round plus on the photo", compact.w < 132 && compact.sizeLine === "block" && compact.plusOnPhoto, JSON.stringify(compact));
  await page.locator(".ptools [data-act=dens][data-n='2']").tap(); await page.waitForTimeout(700);
  // Below 360px there is no three-per-row choice.
  await page.setViewportSize({ width: 340, height: 740 }); await page.waitForTimeout(500);
  const narrow = await page.evaluate(() => [...document.querySelectorAll(".ptools [data-act=dens]")].map(b => b.dataset.n).join(","));
  ok("Below 360px the per-row choice is 1 or 2 only", narrow === "1,2", narrow);
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  const outCard = page.locator(".pc", { has: page.locator(".chip.out") }).first();
  await outCard.locator(".chip.out").first().tap(); await page.waitForTimeout(300);
  ok("An out-of-stock size disables Add and says Sold Out", await page.locator(".pc", { has: page.locator(".chip.out[aria-pressed=true]") }).first().locator("[data-act=add]").isDisabled());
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
  await page.locator(".abar [data-act=conext]").tap(); await page.waitForTimeout(600);
  ok("Place Order leads to Order Received with the phone number", /0712 884 210/.test(await page.locator("main").textContent()));
  ok("No page errors in the prototype", errors.length === 0, errors.join("; "));
  await ctx.close();
}
await browser.close();
for (const r of results) console.log(r.join("  "));
console.log(`${results.filter(r => r[0] === "PASS").length}/${results.length} passed`);
