// Shopper-style checks of the phone/tablet product page. Local server only (127.0.0.1:3403).
// Writes nothing to the database: analytics posts are intercepted and answered locally.
import { chromium } from "playwright";

const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const MULTIX = "multix-multipurpose-detergent-lemon-fresh"; // 750ML, 5LT
const results = [];
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`); };

const browser = await chromium.launch();
async function open(path, { width = 390, height = 844, lang = "en", reduce = false, touch = true, block, analytics = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); } catch {} }, lang);
  // The tracker skips automated browsers on purpose; present this one as a shopper's to see what it would send.
  if (analytics) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false }));
  const events = [];
  // Answered here: nothing reaches the server or the database.
  await ctx.route("**/api/events", async route => { try { events.push(...(route.request().postDataJSON()?.events ?? [])); } catch { /* not JSON */ } await route.fulfill({ status: 204, body: "" }); });
  if (block) await ctx.route(block, route => route.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(`${base}${lang === "sw" ? "/sw" : ""}${path}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
  return { ctx, page, events, errors, cdp: await ctx.newCDPSession(page) };
}
async function swipe(cdp, page, dx) {
  const box = await page.locator("[data-pdp=frame]").boundingBox();
  const y = box.y + box.height / 2, x0 = box.x + box.width / 2 + (dx < 0 ? 80 : -80);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y }] });
  for (let i = 1; i <= 10; i++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + (dx * i) / 10, y: y + i * 0.4 }] }); await page.waitForTimeout(16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}
const visibleText = page => page.evaluate(() => document.body.innerText);

try {
  // 1. Swipe between sizes: next size's page, no scroll jump, no cross-fade, analytics on each page.
  {
    const { ctx, page, events, errors, cdp } = await open(`/product/${MULTIX}-5lt`, { analytics: true });
    await page.evaluate(() => window.scrollTo(0, 60));
    await page.waitForTimeout(1600);
    const y0 = await page.evaluate(() => scrollY);
    const views0 = events.filter(e => e?.event === "product_view").length;
    await swipe(cdp, page, 160); // finger moves right = previous size (750ML)
    await page.waitForURL(`**/product/${MULTIX}-750ml`, { timeout: 8000 });
    await page.waitForTimeout(500);
    const y1 = await page.evaluate(() => scrollY);
    const layers = await page.locator("[data-pdp=slide][data-current=true] img").count();
    ok("swipe right opens the previous size's own page", page.url().endsWith(`${MULTIX}-750ml`));
    ok("swipe does not move the page", Math.abs(y1 - y0) <= 1, `scrollY ${y0} -> ${y1}`);
    ok("swipe hands over the photo (one layer, no cross-fade)", layers === 1, `${layers} layer(s)`);
    const chip = await page.locator(".pdp-chip[aria-current=true] .pdp-chip-size").textContent();
    ok("the chosen chip follows the swipe", chip.trim() === "750ML", chip);
    await page.waitForTimeout(1600);
    const views1 = events.filter(e => e?.event === "product_view").length;
    const skus = events.filter(e => e?.event === "product_view").map(e => e.sku).join(",");
    ok("analytics: a product view per size page", views0 >= 1 && views1 > views0, `${views0} -> ${views1} (${skus})`);
    await swipe(cdp, page, 160); // already the first size: stays
    await page.waitForTimeout(700);
    ok("swiping past the first size stays put", page.url().endsWith(`${MULTIX}-750ml`));
    ok("no page errors while swiping", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // 2. Chip tap: cross-fade (two layers, the new one fading in), gentle scroll, never to the top.
  {
    const { ctx, page } = await open(`/product/${MULTIX}-750ml`);
    await page.evaluate(() => window.scrollTo(0, 420));
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      window.__fade = [];
      const mo = new MutationObserver(() => {
        const imgs = document.querySelectorAll("[data-pdp=slide][data-current=true] img");
        if (imgs.length > 1) window.__fade.push({ t: performance.now(), n: imgs.length, y: scrollY });
      });
      mo.observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await page.locator(".pdp-chip", { hasText: "5LT" }).click();
    await page.waitForURL(`**/product/${MULTIX}-5lt`);
    await page.waitForTimeout(900);
    const fade = await page.evaluate(() => window.__fade);
    const y = await page.evaluate(() => scrollY);
    ok("size chip: photo cross-fades (old and new layers together)", fade.length > 0, `${fade.length} frames with 2 layers`);
    ok("size chip: page glides to the photo, not the very top", y > 0 && y < 420, `scrollY 420 -> ${y}`);
    await ctx.close();
  }

  // 3. Add To Cart: widths glide together, saved cart survives a reload, bar shows unit price.
  {
    const { ctx, page } = await open(`/product/${MULTIX}-5lt`);
    const row = page.locator(".pdp-add-row");
    await row.locator("button[aria-label='Increase Quantity']").click();
    await page.evaluate(() => {
      const r = document.querySelector(".pdp-add-row");
      window.__w = [];
      const t0 = performance.now();
      const step = () => {
        const [stp, btn] = [r.children[0], r.children[1]].map(e => e.getBoundingClientRect().width);
        window.__w.push({ t: Math.round(performance.now() - t0), stp, btn });
        if (performance.now() - t0 < 600) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    await row.locator("button", { hasText: "Add To Cart" }).click();
    await page.waitForTimeout(700);
    const w = await page.evaluate(() => window.__w);
    const total = w.map(f => Math.round(f.stp + f.btn));
    const steps = new Set(w.map(f => Math.round(f.stp))).size;
    ok("Add: quantity and button widths glide (many in-between widths)", steps >= 6, `${steps} distinct widths`);
    ok("Add: the two widths always add up to the row (nothing below moves)", Math.max(...total) - Math.min(...total) <= 1, `${Math.min(...total)}-${Math.max(...total)}`);
    const saved = await page.evaluate(() => Object.keys(localStorage).filter(k => /cart/i.test(k)).map(k => localStorage.getItem(k)).join(""));
    ok("saved cart holds 2 of this size", /EP01-A02/.test(saved) && /2/.test(saved), saved.slice(0, 80));
    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => document.querySelector(".pdp-add-row")?.dataset.inCart === "true", null, { timeout: 8000 }).catch(() => {});
    ok("saved cart survives a reload", await page.evaluate(() => document.querySelector(".pdp-add-row")?.dataset.inCart === "true"));
    const note = await page.locator("[data-pdp=note]").textContent();
    ok("stock note says it is in the cart", /2 In Cart/.test(note), note);
    // Bar: hidden while the row is on screen, shows after it scrolls away above.
    const hidden = await page.locator("[data-pdp-bar]").getAttribute("data-visible");
    await page.evaluate(() => { const r = document.querySelector(".pdp-add-row").getBoundingClientRect(); window.scrollTo(0, scrollY + r.bottom + 40); });
    await page.waitForTimeout(500);
    const shown = await page.locator("[data-pdp-bar]").getAttribute("data-visible");
    const barText = await page.locator("[data-pdp-bar]").innerText();
    ok("bar hidden while the in-page Add is on screen", hidden === "false");
    ok("bar shows once the in-page Add has scrolled away", shown === "true");
    ok("bar shows this product's price, not the basket total", barText.includes("34,000") && !barText.includes("68,000"), barText.replace(/\s+/g, " "));
    ok("bar names the product and size", /Multix Lemon Fresh · 5LT/.test(barText));
    await ctx.close();
  }

  // 4. Small phone: the Add row starts below the screen, so the bar must NOT show yet.
  {
    const { ctx, page } = await open(`/product/${MULTIX}-5lt`, { width: 320, height: 568 });
    await page.waitForTimeout(400);
    const rowTop = await page.evaluate(() => document.querySelector(".pdp-add-row").getBoundingClientRect().top);
    const vis = await page.locator("[data-pdp-bar]").getAttribute("data-visible");
    ok("320x568: Add row below the screen at first, and no bar", rowTop > 568 && vis === "false", `row top ${Math.round(rowTop)}`);
    await ctx.close();
  }

  // 5. Zoom: labelled, opens enlarged, page scroll locked, Back and Escape close it.
  for (const [width, height, touch] of [[390, 844, true], [1440, 900, true], [1440, 900, false]]) {
    const { ctx, page } = await open(`/product/${MULTIX}-5lt`, { width, height, touch });
    const zoom = page.locator("[data-pdp=frame] [data-pdp=zoom]");
    const visible = await zoom.isVisible();
    if (!touch) { ok(`zoom hidden on a mouse laptop (${width})`, !visible); await ctx.close(); continue; }
    ok(`zoom labelled and visible on touch (${width})`, visible && (await zoom.innerText()).includes("Zoom Photo"));
    await zoom.click();
    const dialog = page.locator("[role=dialog][aria-modal=true]");
    await dialog.waitFor();
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(300);
    const y1 = await page.evaluate(() => scrollY);
    ok(`zoom: the page behind does not scroll (${width})`, y0 === y1, `${y0} -> ${y1}`);
    const img = await dialog.locator("img").boundingBox();
    ok(`zoom opens enlarged (${width})`, img.width >= width - 2, `${Math.round(img.width)}px wide`);
    await page.goBack();
    await page.waitForTimeout(400);
    ok(`zoom: Back closes it and stays on the product (${width})`, (await dialog.count()) === 0 && page.url().endsWith(`${MULTIX}-5lt`));
    await zoom.click();
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    ok(`zoom: Escape closes it (${width})`, (await dialog.count()) === 0);
    await ctx.close();
  }

  // 6. Stock limits, sold out, links to each size, item code, structured data.
  {
    const { ctx, page } = await open("/product/flax-floor-disinfectant-pine-1lt");
    const plus = page.locator(".pdp-add-row button[aria-label='Increase Quantity']");
    for (let i = 0; i < 6; i++) if (await plus.isEnabled()) await plus.click();
    const qty = await page.locator(".pdp-add-row input").inputValue();
    const note = (await page.locator("[data-pdp=note]").textContent()).trim();
    ok("low stock: picker stops at the stock and says so", qty === "4" && !(await plus.isEnabled()) && note === "Only 4 left", `qty ${qty}, note "${note}"`);
    await ctx.close();
  }
  for (const lang of ["en", "sw"]) {
    const { ctx, page } = await open("/product/ozone-liquid-laundry-detergent-ocean-breeze-5lt", { lang });
    const hrefs = await page.locator(".pdp-chip").evaluateAll(as => as.map(a => a.getAttribute("href")));
    const prefix = lang === "sw" ? "/sw/product/" : "/product/";
    ok(`${lang}: every size is a real link`, hrefs.length === 2 && hrefs.every(h => h.startsWith(prefix)), hrefs.join(" "));
    ok(`${lang}: sold out - Add disabled, chip crossed out`, await page.locator(".pdp-actions > button").isDisabled() && (await page.locator(".pdp-chip-out[aria-current=true]").count()) === 1);
    const text = await visibleText(page);
    const ld = await page.locator("script[type='application/ld+json']").first().textContent();
    const sku = JSON.parse(ld).sku;
    ok(`${lang}: item code hidden from shoppers, kept in structured data`, !text.includes(sku) && !!sku, sku);
    await page.locator("[data-pdp=folds] button", { hasText: lang === "sw" ? /Taarifa/ : /Product Details/ }).click();
    await page.waitForTimeout(400);
    ok(`${lang}: Product Details folds open without the item code`, !(await visibleText(page)).includes(sku));
    await ctx.close();
  }

  // 7. Missing photo: says so in words, no broken image.
  {
    const { ctx, page } = await open(`/product/${MULTIX}-5lt`, { block: /EP01-A02|ep01-a02/i });
    await page.waitForTimeout(500);
    const missing = page.locator("[data-pdp=slide][data-current=true] [data-pdp=missing]");
    ok("missing photo: a clear 'No photo' panel", await missing.isVisible() && (await missing.innerText()).includes("No photo"));
    ok("missing photo: no zoom offered", (await page.locator("[data-pdp=frame] [data-pdp=zoom]").count()) === 0);
    await ctx.close();
  }

  // 8. Reduced motion: the swipe settles without sliding.
  {
    const { ctx, page } = await open(`/product/${MULTIX}-5lt`, { reduce: true });
    const t = await page.evaluate(() => getComputedStyle(document.querySelector(".pdp-track")).transitionDuration);
    ok("reduced motion: the photo row does not slide", parseFloat(t) <= 0.0001, t);
    await ctx.close();
  }
} finally {
  await browser.close();
}
const failed = results.filter(r => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exitCode = failed.length ? 1 : 0;
