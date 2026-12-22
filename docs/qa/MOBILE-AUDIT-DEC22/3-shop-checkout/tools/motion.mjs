// Reduced-motion pass: sample positions every animation frame after each action and report
// how long things keep moving. Run with and without reduced motion to compare.
import { launch, phone, go, wait, sw, shot } from "./lib.mjs";

const lang = process.argv[2] ?? "en";
const browser = await launch();

async function sample(page, selector, ms = 700) {
  return page.evaluate(([selector, ms]) => new Promise(resolve => {
    const start = performance.now(); const frames = [];
    const read = () => {
      const el = document.querySelector(selector);
      if (el) { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); frames.push([Math.round(performance.now() - start), Math.round(r.top), Math.round(r.left), Math.round(r.width), Math.round(r.height), (+s.opacity).toFixed(2)]); }
      if (performance.now() - start < ms) requestAnimationFrame(read); else resolve(frames);
    };
    requestAnimationFrame(read);
  }), [selector, ms]);
}
const settle = frames => {
  if (!frames.length) return "not found";
  const last = JSON.stringify(frames.at(-1).slice(1));
  const firstStable = frames.findIndex(f => JSON.stringify(f.slice(1)) === last);
  const distinct = new Set(frames.map(f => JSON.stringify(f.slice(1)))).size;
  return `moving for ~${frames[firstStable]?.[0] ?? "?"}ms, ${distinct} distinct states`;
};

try {
  for (const reduced of [false, true]) {
    const results = {};
    const page = await phone(browser, [390, 844], { lang, reduced, cart: [{ sku: "EP20-A09", quantity: 1 }] });
    await go(page, sw(lang, "/shop"));
    const sheetTap = page.locator('.shop-bar > button[aria-haspopup="dialog"]').tap();
    const sheet = sample(page, "[role=dialog] h2, dialog[open] h2, [role=dialog]");
    await sheetTap; results.filterSheet = settle(await sheet);
    await page.keyboard.press("Escape"); await wait(600);
    const add = page.locator(".product-tile button[aria-label^='" + (lang === "sw" ? "Weka" : "Add") + "']:not([disabled])").nth(1);
    await add.scrollIntoViewIfNeeded(); await wait(300);
    const cardId = await add.evaluate(el => { el.closest("[data-open]").id = "probe-card"; return "#probe-card"; });
    const addTap = add.tap(); const control = sample(page, cardId);
    await addTap; results.cardPlusGrow = settle(await control);
    await wait(1800);
    await page.evaluate(() => scrollBy(0, -300)); await wait(500);
    const cartTap = page.locator('[data-qa="mobile-dock"] button[aria-haspopup="dialog"]').last().tap();
    const drawer = sample(page, "dialog.slide-over > *");
    await cartTap; results.cartDrawer = settle(await drawer);
    await go(page, sw(lang, "/checkout"));
    await page.locator("#fullName").fill("Asha Juma"); await page.locator("#phone").fill("0712 884 210");
    await page.evaluate(() => document.activeElement?.blur()); await wait(300);
    const barTap = page.locator("[data-checkout-bar] button").tap();
    const step = sample(page, "#step-2", 1500);
    await barTap; results.stepScroll = settle(await step);
    await wait(1200);
    if ((await page.locator("#zoneSlug").getAttribute("aria-expanded")) === "true") { await page.keyboard.press("Escape"); await wait(500); }
    const menuTap = page.locator("#zoneSlug").tap();
    const menu = sample(page, ".glide-select__menu");
    await menuTap; results.areaMenu = settle(await menu);
    await shot(page, `motion-${lang}-${reduced ? "reduced" : "full"}-menu`);
    console.log(reduced ? "REDUCED" : "FULL MOTION", JSON.stringify(results, null, 1));
    await page.context().close();
  }
} finally {
  await browser.close();
}
