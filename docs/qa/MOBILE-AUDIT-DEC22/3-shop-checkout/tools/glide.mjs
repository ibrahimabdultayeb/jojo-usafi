// Glide Select (delivery area) by touch: tap outside, scroll while open, keyboard-sized screen.
import { launch, phone, go, wait, shot, sw } from "./lib.mjs";

const [lang = "en", sizeArg = "360x640"] = process.argv.slice(2);
const [W, H] = sizeArg.split("x").map(Number);
const browser = await launch();
try {
  for (const rep of [1, 2]) {
    const page = await phone(browser, [W, H], { lang, cart: [{ sku: "EP20-A09", quantity: 1 }] });
    await go(page, sw(lang, "/checkout"));
    await page.locator("#fullName").fill("Asha Juma"); await page.locator("#phone").fill("0712 884 210");
    await page.evaluate(() => document.activeElement?.blur()); await wait(300);
    await page.locator("[data-checkout-bar] button").tap(); await wait(1400);
    const trig = page.locator("#zoneSlug");
    const r = {};
    r.autoOpen = await trig.getAttribute("aria-expanded");
    // 1. Tap outside the menu, on the address box beneath it.
    const menu = page.locator(".glide-select__menu");
    const mb = await menu.boundingBox();
    const ab = await page.locator("#address").boundingBox();
    r.menuCoversAddress = !!(mb && ab && ab.y < mb.y + mb.height);
    await page.touchscreen.tap(W - 12, Math.min(H - 90, (mb?.y ?? 300) + (mb?.height ?? 100) + 30)); await wait(500);
    r.afterOutsideTap = { expanded: await trig.getAttribute("aria-expanded"), focused: await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName), value: await page.locator("select[name=zoneSlug], input[name=zoneSlug]").first().inputValue().catch(() => "?") };
    // 2. Open, then scroll the page with the menu open.
    await trig.tap(); await wait(500);
    const before = await menu.boundingBox(); const tb = await trig.boundingBox();
    await page.mouse.wheel(0, 180); await wait(600);
    const afterMenu = await menu.boundingBox().catch(() => null); const afterTrig = await trig.boundingBox();
    r.scrollWhileOpen = { menuGapBefore: before && tb ? Math.round(before.y - (tb.y + tb.height)) : null, menuGapAfter: afterMenu ? Math.round(afterMenu.y - (afterTrig.y + afterTrig.height)) : "closed", stillOpen: await trig.getAttribute("aria-expanded") };
    await shot(page, `scen/glide-${lang}-${W}x${H}-r${rep}-scrolled`);
    // 3. Short screen (keyboard-sized): does the open menu fit?
    await page.setViewportSize({ width: W, height: Math.round(H * 0.55) }); await wait(500);
    if ((await trig.getAttribute("aria-expanded")) !== "true") { await trig.scrollIntoViewIfNeeded(); await trig.tap(); await wait(500); }
    const small = await menu.boundingBox().catch(() => null);
    r.shortScreen = small ? { top: Math.round(small.y), bottom: Math.round(small.y + small.height), viewport: Math.round(H * 0.55) } : "closed";
    await shot(page, `scen/glide-${lang}-${W}x${H}-r${rep}-short`);
    console.log(`rep ${rep}`, JSON.stringify(r));
    await page.context().close();
  }
} finally {
  await browser.close();
}
