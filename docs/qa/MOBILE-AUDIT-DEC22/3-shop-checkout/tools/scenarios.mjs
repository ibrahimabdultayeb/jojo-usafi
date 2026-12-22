// Targeted shopper scenarios. Each runs twice (rep 1 and rep 2) to confirm it reproduces.
//   node scenarios.mjs <scenario> [lang] [WxH]
import { launch, phone, go, shot, audit, save, wait, sw, BASE } from "./lib.mjs";

const [which, lang = "en", sizeArg = "360x640"] = process.argv.slice(2);
const [W, H] = sizeArg.split("x").map(Number);
const SMALL_CART = [{ sku: "EP05-A03", quantity: 2 }, { sku: "EP20-A09", quantity: 1 }, { sku: "EP09-A07", quantity: 3 }];
const BIG_CART = ["EP05-A03", "EP05-B02", "EP05-B03", "EP05-C02", "EP20-A09", "EP20-A10", "EP21-A07", "EP09-A07", "EP17-A07", "EP19-A07", "EP10-D05", "EP10-C05", "EP12-A07", "EP02-B06"]
  .map((sku, i) => ({ sku, quantity: i === 0 ? 12 : 1 + (i % 3) }));
const bar = page => page.locator("[data-checkout-bar] button, [data-checkout-bar] a");
const text = async (page, sel = "main, body") => (await page.locator(sel).first().innerText().catch(() => "")).replace(/\s+/g, " ").trim();
const values = page => page.evaluate(() => Object.fromEntries(["fullName", "phone", "email", "address"].map(id => [id, document.getElementById(id)?.value ?? null])));

async function fillCheckout(page, { name = "Asha Juma", phoneNo = "0712 884 210", address = "Mikocheni B, Mtaa wa Kilimani, nyumba ya geti jeusi", toStep = 3 } = {}) {
  await page.locator("#fullName").fill(name);
  await page.locator("#phone").fill(phoneNo);
  if (toStep === 1) return;
  await bar(page).tap(); await wait(1200);
  if ((await page.locator("#zoneSlug").getAttribute("aria-expanded")) !== "true") { await page.locator("#zoneSlug").tap(); await wait(500); }
  await page.locator("[role=option]").nth(1).tap(); await wait(1200);
  await page.locator("#address").fill(address);
  if (toStep === 2) return;
  await page.evaluate(() => document.activeElement?.blur()); await wait(300);
  await bar(page).tap(); await wait(1200);
}

const scenarios = {
  // Refresh and Back on the order-received screen.
  async "refresh-confirmation"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/checkout"));
    await fillCheckout(page);
    await bar(page).tap();
    await page.locator("[data-qa-anchor=checkout-confirmation]").waitFor({ timeout: 20000 }); await wait(800);
    out.order = (await text(page, "[data-qa-anchor=order-number]"));
    out.urlAfterPlace = page.url().replace(BASE, "");
    await shot(page, `scen/refresh-confirmation-${lang}-r${rep}-a-received`);
    await page.reload({ waitUntil: "load" }); await wait(1500);
    out.afterReload = (await text(page, "main")).slice(0, 220);
    out.orderStillShown = (await text(page, "main")).includes(out.order);
    await shot(page, `scen/refresh-confirmation-${lang}-r${rep}-b-after-reload`);
    await page.goBack({ waitUntil: "load" }).catch(() => {}); await wait(1200);
    out.afterBack = page.url().replace(BASE, "") + " :: " + (await text(page, "main")).slice(0, 140);
    await shot(page, `scen/refresh-confirmation-${lang}-r${rep}-c-after-back`);
    return page;
  },

  // Browser Back from checkout steps 2 and 3, then returning.
  async "back-mid-checkout"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/cart"));
    await bar(page).tap(); await page.waitForURL(/checkout/); await wait(1200);
    await fillCheckout(page, { toStep: 2 });
    await shot(page, `scen/back-mid-checkout-${lang}-r${rep}-a-step2`);
    await page.goBack({ waitUntil: "load" }); await wait(1200);
    out.backFromStep2 = page.url().replace(BASE, "");
    await shot(page, `scen/back-mid-checkout-${lang}-r${rep}-b-after-back`);
    await page.goForward({ waitUntil: "load" }).catch(() => {}); await wait(1500);
    out.forwardUrl = page.url().replace(BASE, "");
    out.valuesAfterForward = await values(page);
    await shot(page, `scen/back-mid-checkout-${lang}-r${rep}-c-after-forward`);
    return page;
  },

  // Refresh in the middle of checkout.
  async "refresh-mid-checkout"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/checkout"));
    await fillCheckout(page, { toStep: 2 });
    out.before = await values(page);
    await page.reload({ waitUntil: "load" }); await wait(1500);
    out.after = await values(page);
    out.stepAfter = await page.locator("[aria-current=step]").first().innerText().catch(() => "?");
    await shot(page, `scen/refresh-mid-checkout-${lang}-r${rep}`);
    return page;
  },

  // Wrong phone number formats.
  async "wrong-phone"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/checkout"));
    await fillCheckout(page, { phoneNo: rep === 1 ? "12345" : "0812 abc" });
    out.stepReached = await page.locator("[aria-current=step]").first().innerText().catch(() => "?");
    await shot(page, `scen/wrong-phone-${lang}-r${rep}-a-step3`);
    await bar(page).tap(); await wait(3000);
    out.after = page.url().replace(BASE, "") + " :: " + (await text(page, "form")).slice(0, 400);
    out.placed = await page.locator("[data-qa-anchor=checkout-confirmation]").count();
    out.focus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    await shot(page, `scen/wrong-phone-${lang}-r${rep}-b-after-place`);
    await shot(page, `scen/wrong-phone-${lang}-r${rep}-c-full`, { full: true });
    return page;
  },

  // Network lost when placing the order, then back.
  async "offline-place"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/checkout"));
    await fillCheckout(page, { name: `Offline Test ${rep}` });
    await page.context().setOffline(true);
    await bar(page).tap(); await wait(6000);
    out.offline = (await text(page, "main")).slice(0, 500);
    await shot(page, `scen/offline-place-${lang}-r${rep}-a-offline`);
    await page.context().setOffline(false); await wait(1500);
    const recover = page.locator("[data-qa-anchor=checkout-recover]");
    out.recoverShown = await recover.count();
    await shot(page, `scen/offline-place-${lang}-r${rep}-b-online`);
    if (out.recoverShown) { await recover.tap(); await wait(5000); }
    else { await bar(page).tap().catch(() => {}); await wait(5000); }
    out.afterRetry = (await text(page, "main")).slice(0, 300);
    out.placed = await page.locator("[data-qa-anchor=checkout-confirmation]").count();
    await shot(page, `scen/offline-place-${lang}-r${rep}-c-retry`);
    return page;
  },

  // Network lost while choosing the delivery area (price check fails).
  async "offline-area"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: SMALL_CART });
    await go(page, sw(lang, "/checkout"));
    await fillCheckout(page, { toStep: 1 });
    await bar(page).tap(); await wait(1200);
    await page.context().setOffline(true);
    if ((await page.locator("#zoneSlug").getAttribute("aria-expanded")) !== "true") await page.locator("#zoneSlug").tap();
    await wait(400);
    await page.locator("[role=option]").nth(2).tap(); await wait(4000);
    out.summary = (await text(page, "aside")).slice(0, 400);
    out.bar = await bar(page).innerText().catch(() => "");
    await shot(page, `scen/offline-area-${lang}-r${rep}-a`);
    await page.locator("aside").scrollIntoViewIfNeeded();
    await shot(page, `scen/offline-area-${lang}-r${rep}-b-summary`);
    await page.context().setOffline(false);
    return page;
  },

  // Track order: found, not found, bad phone, offline.
  async "track"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    const order = process.env.ORDER ?? "JU-000008";
    const cases = [["found", order, "0712 884 210"], ["not-found", "JU-999999", "0712 884 210"], ["wrong-phone", order, "0799 000 111"], ["bad-phone", order, "123"]];
    out.results = {};
    out.posts = [];
    page.on("request", r => { if (r.method() === "POST") out.posts.push(r.url().replace(BASE, "")); });
    for (const [name, number, phoneNo] of cases) {
      await go(page, sw(lang, "/track-order"));
      await page.locator("#order-number").fill(number);
      await page.locator("#phone").fill(phoneNo);
      out.valuesBefore = [await page.locator("#order-number").inputValue(), await page.locator("#phone").inputValue(), await page.locator("form:has(#order-number) button[type=submit]").innerText()];
      await wait(900); // a human pause after typing; the page auto-scrolls the focused field first
      await page.locator("form:has(#order-number) button[type=submit]").scrollIntoViewIfNeeded(); await wait(300);
      await page.locator("form:has(#order-number) button[type=submit]").tap(); await wait(3500);
      out.results[name] = { scrollY: await page.evaluate(() => Math.round(scrollY)), focus: await page.evaluate(() => (document.activeElement?.innerText || document.activeElement?.id || "").slice(0, 80)), text: (await text(page, "main")).replace(/^.*?Track Order|^.*?Fuatilia Agizo/, "").slice(0, 420) };
      await shot(page, `scen/track-${lang}-r${rep}-${name}`);
      if (name === "found") await shot(page, `scen/track-${lang}-r${rep}-${name}-full`, { full: true });
    }
    await go(page, sw(lang, "/track-order"));
    await page.locator("#order-number").fill(order); await page.locator("#phone").fill("0712 884 210");
    await wait(900);
    await page.context().setOffline(true);
    await page.locator("form:has(#order-number) button[type=submit]").scrollIntoViewIfNeeded(); await wait(300);
    await page.locator("form:has(#order-number) button[type=submit]").tap(); await wait(5000);
    out.results.offline = (await text(page, "main")).replace(/^.*?Track Order|^.*?Fuatilia Agizo/, "").slice(0, 300);
    await shot(page, `scen/track-${lang}-r${rep}-offline`);
    await page.context().setOffline(false);
    return page;
  },

  // Contact page and Report An Issue: empty and wrong submissions.
  async "report"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    await go(page, sw(lang, "/contact#report"), { settle: 1500 });
    const form = page.locator("#report form, form:has(textarea[name=message])").first();
    out.openFromLink = await form.isVisible();
    out.scrollFromLink = await page.evaluate(() => Math.round(scrollY));
    await shot(page, `scen/report-${lang}-r${rep}-a-from-link`);
    if (!out.openFromLink) {
      await page.locator("button").filter({ hasText: lang === "sw" ? /Ripoti|Tatizo/ : /Report A Problem/ }).first().tap(); await wait(800);
    }
    await form.scrollIntoViewIfNeeded();
    await shot(page, `scen/report-${lang}-r${rep}-a2-open`);
    out.fields = (await audit(page)).fields;
    out.smallTargets = (await audit(page)).smallTargets.filter(t => !/mobile-dock|Home|Shop|Search|Help|Cart/.test(t.el));
    await form.locator("button[type=submit]").tap(); await wait(800);
    out.emptySubmit = await page.evaluate(() => { const el = document.activeElement; return `${el?.name || el?.id || el?.tagName}: ${el?.validationMessage ?? ""}`; });
    await shot(page, `scen/report-${lang}-r${rep}-b-empty`);
    await form.locator("input[name=orderNumber]").fill("JU-999999");
    await form.locator("input[name=phone]").fill("123");
    const kind = form.locator(".glide-select button, button[aria-haspopup=listbox]").first();
    if (await kind.count()) { await kind.tap(); await wait(500); await shot(page, `scen/report-${lang}-r${rep}-c-kind-open`); await page.locator("[role=option]").nth(1).tap().catch(() => {}); await wait(400); }
    await form.locator("textarea[name=message]").fill("Chupa ilifika imevunjika.");
    await form.locator("button[type=submit]").tap(); await wait(3000);
    out.wrongSubmit = (await text(page, "#issue-response")) || await page.evaluate(() => { const el = document.activeElement; return `${el?.name || el?.id}: ${el?.validationMessage ?? ""}`; });
    await shot(page, `scen/report-${lang}-r${rep}-d-wrong`);
    return page;
  },

  // A very full cart: cart page, drawer, checkout summary.
  async "bigcart"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang, cart: BIG_CART });
    await go(page, sw(lang, "/cart"));
    out.cart = await audit(page);
    await shot(page, `scen/bigcart-${lang}-r${rep}-a-cart`);
    await shot(page, `scen/bigcart-${lang}-r${rep}-b-cart-full`, { full: true });
    await go(page, sw(lang, "/checkout"));
    await shot(page, `scen/bigcart-${lang}-r${rep}-c-checkout-full`, { full: true });
    out.checkout = await audit(page);
    out.docHeights = { cart: out.cart.docHeight, checkout: out.checkout.docHeight };
    await go(page, sw(lang, "/shop"));
    await page.locator('[data-qa="mobile-dock"] button[aria-haspopup="dialog"]').last().tap(); await wait(900);
    await shot(page, `scen/bigcart-${lang}-r${rep}-d-drawer`);
    out.drawer = await audit(page);
    return page;
  },

  // Show More, open a product, come Back: is the place in the list kept?
  async "showmore-back"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    await go(page, sw(lang, "/shop"));
    const more = page.locator(".shop-shell button").filter({ hasText: lang === "sw" ? /Onyesha Zaidi/ : /Show More/ });
    await more.scrollIntoViewIfNeeded(); await shot(page, `scen/showmore-${lang}-r${rep}-a-button`);
    await more.tap(); await wait(1200);
    out.urlAfterMore = page.url().replace(BASE, "");
    out.cardsAfterMore = await page.locator(".product-tile").count();
    out.focusAfterMore = await page.evaluate(() => document.activeElement?.innerText?.slice(0, 60));
    await shot(page, `scen/showmore-${lang}-r${rep}-b-after-more`);
    const target = page.locator("a.product-card-title-link").nth(30);
    await target.scrollIntoViewIfNeeded(); await wait(400);
    out.targetName = (await target.innerText()).replace(/\s+/g, " ");
    out.scrollBefore = await page.evaluate(() => Math.round(scrollY));
    await target.tap(); await page.waitForURL(/product/); await wait(1200);
    await page.goBack({ waitUntil: "load" }); await wait(1800);
    out.urlAfterBack = page.url().replace(BASE, "");
    out.scrollAfterBack = await page.evaluate(() => Math.round(scrollY));
    out.cardsAfterBack = await page.locator(".product-tile").count();
    out.targetVisibleAfterBack = await page.locator("a.product-card-title-link").filter({ hasText: out.targetName.split(" ")[0] }).count();
    await shot(page, `scen/showmore-${lang}-r${rep}-c-after-back`);
    return page;
  },

  // Filter from deep in the list, then Back.
  async "filter-back"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    await go(page, sw(lang, "/shop"));
    await page.evaluate(() => window.scrollTo(0, 2200)); await wait(600);
    await shot(page, `scen/filter-back-${lang}-r${rep}-a-deep`);
    out.toTopShown = await page.locator(".shop-bar button[aria-label]").count();
    await page.locator('.shop-bar > button[aria-haspopup="dialog"]').tap(); await wait(700);
    const sheet = page.getByRole("dialog");
    out.sheetScrollToCategory = await sheet.locator("legend").last().evaluate(el => Math.round(el.getBoundingClientRect().top));
    await sheet.locator("label.shop-choice").filter({ hasText: lang === "sw" ? /Kufulia/ : /Laundry/ }).tap(); await wait(300);
    await shot(page, `scen/filter-back-${lang}-r${rep}-b-sheet`);
    await sheet.getByRole("button", { name: lang === "sw" ? /Onyesha Bidhaa/ : /Show \d+/ }).tap(); await wait(1800);
    out.afterApply = { url: page.url().replace(BASE, ""), scrollY: await page.evaluate(() => Math.round(scrollY)) };
    await shot(page, `scen/filter-back-${lang}-r${rep}-c-applied`);
    await page.goBack({ waitUntil: "load" }); await wait(1800);
    out.afterBack = { url: page.url().replace(BASE, ""), scrollY: await page.evaluate(() => Math.round(scrollY)), heading: await text(page, ".shop-shell h1") };
    await shot(page, `scen/filter-back-${lang}-r${rep}-d-back`);
    return page;
  },

  // Product page: zoom, delivery details, related products, size change, quantity typing.
  async "pdp"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    await go(page, sw(lang, "/product/ozone-liquid-laundry-detergent-ocean-breeze-1500ml"));
    out.photo = await page.locator("[data-pdp=frame]").boundingBox();
    const zoom = page.getByRole("button", { name: lang === "sw" ? /Kuza Picha/ : /Zoom Photo/ }).first();
    await zoom.tap(); await wait(900);
    await shot(page, `scen/pdp-${lang}-r${rep}-a-zoom`);
    out.zoom = await audit(page);
    await page.goBack().catch(() => {}); await wait(1200);
    out.afterBackFromZoom = page.url().replace(BASE, "");
    await shot(page, `scen/pdp-${lang}-r${rep}-b-back-from-zoom`);
    await go(page, sw(lang, "/product/ozone-liquid-laundry-detergent-ocean-breeze-1500ml"));
    const qty = page.locator(".pdp-add-row input");
    await qty.tap(); await wait(200);
    await page.keyboard.type("250"); await wait(200);
    await page.locator("h1").tap(); await wait(400);
    out.qtyTyped250 = await qty.inputValue();
    await page.locator(".pdp-add-row button").filter({ hasText: lang === "sw" ? /Weka Kikapuni/ : /Add To Cart/ }).tap(); await wait(800);
    out.inCart = await page.evaluate(() => localStorage.getItem("jojo-usafi.cart.v1"));
    out.barText = (await text(page, "[data-pdp-bar]"));
    const details = page.locator("button").filter({ hasText: lang === "sw" ? /^Maelezo$/ : /^Details$/ }).first();
    if (await details.count()) { await details.scrollIntoViewIfNeeded(); await details.tap(); await wait(600); }
    await shot(page, `scen/pdp-${lang}-r${rep}-c-details`);
    const related = page.locator(".pdp-related");
    await related.scrollIntoViewIfNeeded(); await wait(500);
    out.related = await related.evaluate(el => [...el.querySelectorAll(".product-tile")].map(t => { const r = t.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), Math.round(r.height)]; }));
    out.relatedScroller = await related.evaluate(el => { const s = [...el.querySelectorAll("*")].find(n => n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)); return s ? [s.scrollWidth, s.clientWidth] : null; });
    await shot(page, `scen/pdp-${lang}-r${rep}-d-related`);
    await go(page, sw(lang, "/product/win-bleach-regular-750ml"));
    await shot(page, `scen/pdp-${lang}-r${rep}-e-soldout`);
    out.soldOut = await audit(page);
    return page;
  },

  // Lose the network while browsing: tap a product card, a category tab, and open the filter sheet.
  async "offline-nav"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    await go(page, sw(lang, "/shop"));
    await page.context().setOffline(true);
    await page.locator("a.product-card-title-link").nth(3).tap(); await wait(4000);
    out.afterCardTap = { url: page.url().replace(BASE, ""), text: (await text(page, "main")).slice(0, 200) };
    await shot(page, `scen/offline-nav-${lang}-r${rep}-a-card`);
    await page.context().setOffline(false);
    await go(page, sw(lang, "/shop"));
    await page.context().setOffline(true);
    await page.locator(".shop-filter-tabs button").nth(1).tap(); await wait(4000);
    out.afterTabTap = { url: page.url().replace(BASE, ""), text: (await text(page, "main")).slice(0, 200) };
    await shot(page, `scen/offline-nav-${lang}-r${rep}-b-tab`);
    await page.context().setOffline(false);
    await go(page, sw(lang, "/product/ozone-liquid-laundry-detergent-ocean-breeze-1500ml"));
    await page.context().setOffline(true);
    await page.locator("fieldset a").first().tap(); await wait(4000);
    out.afterSizeTap = { url: page.url().replace(BASE, ""), text: (await text(page, "main")).slice(0, 200) };
    await shot(page, `scen/offline-nav-${lang}-r${rep}-c-size`);
    await page.context().setOffline(false);
    return page;
  },

  // Empty states.
  async "empty"(browser, rep, out) {
    const page = await phone(browser, [W, H], { lang });
    for (const [name, path] of [["cart", "/cart"], ["checkout", "/checkout"], ["search", "/shop?q=zzzzqqq"], ["brand0", "/shop?brand=vexa"], ["badproduct", "/product/not-a-real-product"], ["badcat", "/shop?category=not-real"]]) {
      const res = await go(page, sw(lang, path));
      out[name] = { status: res?.status(), text: (await text(page, "main")).slice(0, 160) };
      await shot(page, `scen/empty-${lang}-r${rep}-${name}`);
    }
    return page;
  },
};

const browser = await launch();
const results = {};
try {
  for (const rep of [1, 2]) {
    const out = {};
    let page;
    try { page = await scenarios[which](browser, rep, out); }
    catch (error) { out.error = String(error).slice(0, 500); }
    out.log = page?.audit;
    results["r" + rep] = out;
    await page?.context().close();
    console.log(`--- ${which} ${lang} ${sizeArg} rep ${rep}`);
    console.log(JSON.stringify(out, (k, v) => (["cart", "checkout", "drawer", "zoom", "soldOut"].includes(k) && v && v.vw ? { smallTargets: v.smallTargets, smallText: v.smallText.slice(0, 6), truncated: v.truncated, covered: v.covered, overflowX: v.overflowX } : v), 1).slice(0, 3500));
  }
} finally {
  save(`scen/${which}-${lang}-${sizeArg}`, results);
  await browser.close();
}
