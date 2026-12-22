// Every in-scope screen at every phone size, in one language. Viewport screenshots + measurements.
//   node sweep.mjs <lang> [--reduced]
import { launch, phone, go, shot, audit, save, wait, sw, SIZES } from "./lib.mjs";

const lang = process.argv[2] ?? "en";
const reduced = process.argv.includes("--reduced");
const CART = [{ sku: "EP05-A03", quantity: 2 }, { sku: "EP20-A09", quantity: 1 }, { sku: "EP09-A07", quantity: 3 }];
const PAGES = [
  ["shop", "/shop"], ["category", "/shop?category=washroom-and-surface-care"], ["brand", "/shop?brand=ozone"],
  ["pdp-long", "/product/ozone-liquid-laundry-detergent-white-breeze-1500ml"], ["pdp-3sizes", "/product/zaptic-antiseptic-250ml"],
  ["pdp-soldout", "/product/softi-handwash-oud-5lt"], ["cart", "/cart"], ["checkout", "/checkout"],
  ["track", "/track-order"], ["contact", "/contact"], ["404", "/no-such-page"],
];
const browser = await launch();
const results = {};
try {
  for (const size of SIZES) {
    const key = `${size[0]}x${size[1]}`;
    const page = await phone(browser, size, { lang, cart: CART, reduced });
    for (const [name, path] of PAGES) {
      try {
        await go(page, sw(lang, path), { settle: 700 });
        results[`${key} ${name}`] = await audit(page);
        await shot(page, `sweep-${lang}${reduced ? "-reduced" : ""}/${key}-${name}`);
        if (name === "pdp-long") { // scroll to the inline Add row so the sticky bar steps aside
          await page.locator(".pdp-add-row").scrollIntoViewIfNeeded(); await page.evaluate(() => scrollBy(0, 160)); await wait(500);
          results[`${key} pdp-row`] = await audit(page);
          await shot(page, `sweep-${lang}${reduced ? "-reduced" : ""}/${key}-pdp-row`);
        }
        if (name === "shop") {
          await page.locator('.shop-bar > button[aria-haspopup="dialog"]').tap(); await wait(700);
          results[`${key} sheet`] = await audit(page);
          await shot(page, `sweep-${lang}${reduced ? "-reduced" : ""}/${key}-sheet`);
          await page.keyboard.press("Escape"); await wait(400);
        }
        if (name === "checkout") {
          await page.locator("#fullName").fill("Asha Juma"); await page.locator("#phone").fill("0712 884 210");
          await page.evaluate(() => document.activeElement?.blur()); await wait(300);
          await page.locator("[data-checkout-bar] button").tap(); await wait(1300);
          results[`${key} area-open`] = await audit(page);
          await shot(page, `sweep-${lang}${reduced ? "-reduced" : ""}/${key}-area-open`);
          await page.locator("[role=option]").nth(1).tap(); await wait(900);
          await page.locator("#address").fill("Mikocheni B, karibu na shule");
          await page.evaluate(() => document.activeElement?.blur()); await wait(300);
          await page.locator("[data-checkout-bar] button").tap(); await wait(1300);
          results[`${key} step3`] = await audit(page);
          await shot(page, `sweep-${lang}${reduced ? "-reduced" : ""}/${key}-step3`);
        }
      } catch (error) {
        results[`${key} ${name}`] = { error: String(error).slice(0, 300) };
      }
    }
    results[`${key} log`] = page.audit;
    console.log(key, "done", page.audit.console.filter(c => !/preload/.test(c)).length, "console errors", page.audit.pageErrors.length, "page errors");
    await page.context().close();
  }
} finally {
  save(`sweep-${lang}${reduced ? "-reduced" : ""}`, results);
  await browser.close();
}
