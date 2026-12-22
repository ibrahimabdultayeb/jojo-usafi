// A real shopper's journey, Home to a placed LOCAL order, by touch.
//   node journey.mjs en 360x640 A      (route A: filter sheet, product page, cart page)
//   node journey.mjs sw 390x844 B      (route B: category tab, quick add on cards, cart drawer)
// Counts every tap (including taps into fields and dismissing the keyboard) and every
// screen (page, sheet, drawer, checkout step). The on-screen keyboard is imitated by
// shrinking the viewport while a text field is focused.
import assert from "node:assert/strict";
import { launch, phone, go, shot, audit, save, wait, sw, BASE } from "./lib.mjs";

const [lang = "en", sizeArg = "360x640", route = "A"] = process.argv.slice(2);
const [W, H] = sizeArg.split("x").map(Number);
const KB = Math.max(260, Math.round(H * 0.42)); // keyboard height
const tag = `journey-${lang}${W}x${H}-${route}`;
const T = lang === "sw" ? {
  gate: "Kiswahili", filters: "Chuja Na Panga", clear: "Futa", show: /Onyesha Bidhaa \d+/, laundry: /Kufulia|Laundry/,
  inc: "Ongeza Idadi", add: "Weka Kikapuni", viewCart: "Ona Kikapu", checkout: "Kamilisha Agizo", more: /Onyesha Zaidi/,
} : {
  gate: "English", filters: "Filter & Sort", clear: "Clear", show: /Show \d+ Products?/, laundry: /Laundry Care/,
  inc: "Increase Quantity", add: "Add To Cart", viewCart: "View Cart", checkout: "Checkout", more: /Show More Products/,
};

const browser = await launch();
const page = await phone(browser, [W, H], { lang, firstVisit: true });
const J = { taps: 0, typedFields: 0, screens: [], steps: [], notes: [], measures: {} };
let n = 0;
const step = async (name, extra = {}) => {
  n++;
  const file = await shot(page, `${tag}/${String(n).padStart(2, "0")}-${name}`);
  J.steps.push({ n, name, url: page.url().replace(BASE, ""), taps: J.taps, ...extra });
  console.log(String(n).padStart(2, "0"), name, "taps", J.taps, page.url().replace(BASE, ""));
  return file;
};
const screen = name => J.screens.push({ name, atTap: J.taps });
const note = text => { J.notes.push(text); console.log("  NOTE", text); };
async function tapOn(locator, label, settle = 500) {
  const el = locator.first();
  await el.waitFor({ state: "visible", timeout: 8000 });
  await el.scrollIntoViewIfNeeded();
  await el.tap();
  J.taps++;
  await wait(settle);
  return el;
}
let keyboard = false;
async function kb(open) {
  if (open === keyboard) return;
  keyboard = open;
  await page.setViewportSize({ width: W, height: open ? H - KB : H });
  await wait(450);
}
async function typeInto(selector, text, label) {
  const field = page.locator(selector).first();
  await field.scrollIntoViewIfNeeded();
  await field.tap(); J.taps++; J.typedFields++;
  await kb(true);
  const box = await field.boundingBox();
  const vis = box && box.y >= 0 && box.y + box.height <= H - KB;
  if (!vis) note(`${label}: focused field not fully visible above the keyboard (y=${Math.round(box?.y)}, h=${Math.round(box?.height)}, visible area ${H - KB})`);
  await field.fill("");
  await page.keyboard.type(text, { delay: 2 });
  await wait(200);
}
async function closeKeyboard() {
  if (!keyboard) return;
  await page.evaluate(() => document.activeElement?.blur());
  J.taps++; // a tap outside / the keyboard's hide key
  await kb(false);
}
const bar = () => page.locator("[data-checkout-bar] button, [data-checkout-bar] a");

try {
  // ---- Home, first visit
  await go(page, sw(lang, "/"));
  screen("home + language chooser");
  await step("home-language-gate");
  await tapOn(page.getByRole("button", { name: new RegExp(T.gate) }), "language");
  await wait(800);
  await step("home");

  if (route === "A") {
    // ---- Shop via the dock
    await tapOn(page.locator('[data-qa="mobile-dock"] a[href$="/shop"]'), "dock shop", 1200);
    screen("shop");
    await step("shop");
    J.measures.shop = await audit(page);

    // ---- Filter by category in the sheet, then undo
    await tapOn(page.locator('.shop-bar > button[aria-haspopup="dialog"]'), "filters", 700);
    screen("filter sheet");
    await step("filter-sheet");
    J.measures.sheet = await audit(page);
    await tapOn(page.getByRole("dialog").locator("label.shop-choice").filter({ hasText: T.laundry }), "category");
    await step("filter-sheet-laundry");
    await tapOn(page.getByRole("dialog").getByRole("button", { name: T.show }), "show", 1600);
    screen("shop filtered");
    await step("shop-laundry");
    const count1 = await page.locator(".shop-shell h2").first().innerText();
    // undo: open sheet, Clear, Show
    await tapOn(page.locator('.shop-bar > button[aria-haspopup="dialog"]'), "filters", 700);
    screen("filter sheet");
    await tapOn(page.getByRole("dialog").getByRole("button", { name: T.clear, exact: true }), "clear");
    await step("filter-sheet-cleared");
    await tapOn(page.getByRole("dialog").getByRole("button", { name: T.show }), "show", 1600);
    screen("shop all");
    const count2 = await page.locator(".shop-shell h2").first().innerText();
    await step("shop-undone", { count1, count2 });
    // back to Laundry via the tab strip (the quicker way)
    const tab = page.locator(".shop-filter-tabs button, .shop-filter-tabs [role=tab]").filter({ hasText: T.laundry });
    await tapOn(tab, "laundry tab", 1600);
    screen("shop filtered");
    await step("shop-laundry-tab");

    // ---- Product page: longest name
    await tapOn(page.locator("a.product-card-title-link").filter({ hasText: /Ocean Breeze/ }).filter({ has: page.locator("xpath=..") }).first(), "card", 1500);
    screen("product page");
    await step("pdp");
    J.measures.pdp = await audit(page);
    // change size to 5LT (only 1 left) and back
    const sizes = page.locator("fieldset a").filter({ hasText: /^5LT/ });
    if (await sizes.count()) {
      await tapOn(sizes, "size 5LT", 1500);
      screen("product page (5LT)");
      await step("pdp-5lt");
      const inc = page.getByRole("button", { name: T.inc });
      note(`5LT (1 left): increase button disabled = ${await inc.first().isDisabled().catch(() => "n/a")}`);
      await tapOn(page.locator("fieldset a").filter({ hasText: /^1500ML/ }), "size 1500ML", 1500);
      screen("product page (1500ML)");
    } else note("no 5LT size link found");
    // quantity 3
    await tapOn(page.getByRole("button", { name: T.inc }), "inc", 300);
    await tapOn(page.getByRole("button", { name: T.inc }), "inc", 300);
    await step("pdp-qty3");
    await tapOn(page.locator(".pdp-add-row button").filter({ hasText: T.add }), "add", 900);
    await step("pdp-added");
    const barText = await page.locator("[data-pdp-bar]").innerText().catch(() => "");
    note("PDP bar after add: " + barText.replace(/\s+/g, " "));
    // View Cart (opens the drawer)
    await tapOn(page.locator(".pdp-add-row button").filter({ hasText: T.viewCart }), "view cart", 900);
    screen("cart drawer");
    await step("cart-drawer");
    J.measures.drawer = await audit(page);
    const full = page.getByRole("dialog").getByRole("link").filter({ hasText: lang === "sw" ? /Kikapu Kizima/ : /View Full Cart/ });
    await tapOn(full, "full cart", 1500);
    screen("cart page");
    await step("cart");
    J.measures.cart = await audit(page);
    await tapOn(bar(), "checkout", 1800);
  } else {
    // ---- Route B: Home category tile/link to Laundry, quick add on cards, drawer checkout
    await page.evaluate(() => window.scrollTo(0, 0));
    const laundry = page.locator("a[href*='category=laundry-care']").first();
    await tapOn(laundry, "home laundry link", 1600);
    screen("shop filtered");
    await step("shop-laundry");
    J.measures.shop = await audit(page);
    // Show more not needed (18 products). Quick add two different cards.
    const adds = page.locator(".product-tile button[aria-label^='" + (lang === "sw" ? "Weka" : "Add") + "']");
    await tapOn(adds.nth(0), "quick add 1", 900);
    await step("card-added-1");
    J.measures.cardAdded = await audit(page);
    await tapOn(adds.nth(2), "quick add 2", 900);
    await step("card-added-2");
    // increase quantity on the first card
    const incs = page.locator(".product-tile [data-open=true] button[aria-label^='" + (lang === "sw" ? "Ongeza idadi" : "Increase quantity") + "']:not([disabled])");
    await tapOn(incs.first(), "card inc", 700);
    await step("card-inc");
    // open cart from the dock
    await page.evaluate(() => window.scrollBy(0, -200)); // the dock returns on scroll up
    await wait(500);
    await tapOn(page.locator('[data-qa="mobile-dock"] button[aria-haspopup="dialog"]').last(), "dock cart", 900);
    screen("cart drawer");
    await step("cart-drawer");
    J.measures.drawer = await audit(page);
    await tapOn(page.getByRole("dialog").getByRole("link").filter({ hasText: T.checkout }), "drawer checkout", 1800);
  }

  // ---- Checkout
  screen("checkout step 1");
  await page.waitForURL(/checkout/);
  await wait(800);
  await step("checkout-1");
  J.measures.checkout1 = await audit(page);
  // submit empty
  await tapOn(bar(), "bar empty", 700);
  const msg1 = await page.evaluate(() => { const el = document.activeElement; return el ? `${el.id}: ${el.validationMessage}` : ""; });
  note("Empty submit -> focus/validation: " + msg1);
  await step("checkout-1-empty-submit");
  // name, wrong phone
  await typeInto("#fullName", "Mwanaisha Abdallah Rajab Mohamed Kassim Al-Hinawy Mwinyimkuu", "name");
  await step("kb-name");
  await typeInto("#phone", "12345", "phone");
  await step("kb-phone");
  await typeInto("#email", "mwanaisha.not-an-email", "email");
  await step("kb-email");
  await closeKeyboard();
  await tapOn(bar(), "bar wrong", 700);
  const msg2 = await page.evaluate(() => { const el = document.activeElement; return el ? `${el.id}: ${el.validationMessage}` : ""; });
  note("Wrong phone/email submit -> " + msg2);
  await step("checkout-1-wrong-submit");
  await typeInto("#email", "", "email clear");
  await typeInto("#phone", "0712 884 210", "phone fix");
  await closeKeyboard();
  await step("checkout-1-filled");
  await tapOn(bar(), "bar to delivery", 1400);
  screen("checkout step 2");
  await step("checkout-2-auto-area");
  J.measures.checkout2 = await audit(page);
  const open = await page.locator("#zoneSlug").getAttribute("aria-expanded");
  note("Area list opened automatically: " + open);
  if (open !== "true") await tapOn(page.locator("#zoneSlug"), "zone", 600);
  const options = page.locator("[role=option]");
  note("Area options: " + (await options.allInnerTexts()).map(s => s.replace(/\s+/g, " ")).join(" | "));
  J.measures.areaMenu = await audit(page);
  await step("checkout-2-area-menu");
  await tapOn(options.nth(1), "area", 1200);
  await step("checkout-2-area-chosen");
  await typeInto("#address", "Mikocheni B, Mtaa wa Kilimani karibu na Shule ya Msingi Mikocheni, nyumba ya geti jeusi yenye maua ya bougainvillea, ghorofa ya tatu, mlango wa kushoto baada ya ngazi. Piga simu ukifika getini.", "address");
  await step("kb-address");
  await closeKeyboard();
  const chip = page.locator("[data-time-chips] button, [role=radio]").filter({ hasText: /\d/ }).first();
  if (await chip.count()) { await tapOn(chip, "time chip", 400); } else note("no time chip found");
  await step("checkout-2-filled");
  await tapOn(bar(), "bar to payment", 1400);
  screen("checkout step 3");
  await step("checkout-3");
  J.measures.checkout3 = await audit(page);
  await tapOn(page.locator("label:has(input[value=digital_on_delivery])"), "digital", 500);
  await step("checkout-3-digital");
  const barLabel = await bar().innerText();
  note("Bar before placing: " + barLabel.replace(/\s+/g, " "));
  await tapOn(bar(), "place order", 400);
  await page.locator("[data-qa-anchor=checkout-confirmation]").waitFor({ timeout: 20000 });
  await wait(1000);
  screen("order received");
  await step("order-received");
  await shot(page, `${tag}/order-received-full`, { full: true });
  J.measures.received = await audit(page);
  const text = await page.locator("[data-qa-anchor=checkout-confirmation]").innerText();
  J.order = text.match(/JU-\d+/)?.[0];
  J.tapsToOrder = J.taps;
  J.screensToOrder = J.screens.length;
  note(`ORDER ${J.order} placed after ${J.taps} taps (${J.typedFields} fields typed) and ${J.screens.length} screens`);
  // ---- Track it from the confirmation
  const track = page.getByRole("link").filter({ hasText: lang === "sw" ? /Fuatilia/ : /Track/ }).first();
  await tapOn(track, "track", 1800);
  screen("track order");
  await step("track-from-confirmation");
  J.measures.track = await audit(page);
} catch (error) {
  J.error = String(error).slice(0, 800);
  console.log("ERROR", J.error);
  await step("error").catch(() => {});
} finally {
  J.log = page.audit;
  save(tag + "/journey", J);
  console.log("taps", J.taps, "screens", J.screens.length, "console", page.audit.console.length, "pageErrors", page.audit.pageErrors.length, "blocked", page.audit.blocked.length);
  await browser.close();
}
