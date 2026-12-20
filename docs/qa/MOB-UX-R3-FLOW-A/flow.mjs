// MOB-UX-R3-FLOW-A phone checks. LOCAL ONLY (local Supabase; never submits an order).
//   node docs/qa/MOB-UX-R3-FLOW-A/flow.mjs <label> <port> [config,...]
// Walks Checkout and Track Order with touch at each phone/tablet size and writes
// results-<label>.json plus small viewport JPGs (<150 KB) next to this file.
// The only server call besides page loads is one Track lookup for a made-up
// order number (a read). Place Order is never pressed.
import { chromium } from "playwright";
import sharp from "sharp";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const [label, port, only] = process.argv.slice(2);
const base = "http://127.0.0.1:" + port;
const configs = {
  "360-en": { width: 360, height: 640, lang: "en" },
  "360-sw": { width: 360, height: 640, lang: "sw" },
  "390-en": { width: 390, height: 844, lang: "en" },
  "412-en": { width: 412, height: 915, lang: "en" },
  "844x390-en": { width: 844, height: 390, lang: "en" },
  "768-en": { width: 768, height: 1024, lang: "en" },
  "390-en-rm": { width: 390, height: 844, lang: "en", reduce: true },
};
const copy = {
  en: { cont: "Continue", morning: "Morning" },
  sw: { cont: "Endelea", morning: null },
};
const wanted = only ? only.split(",") : Object.keys(configs);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();
const results = [];

async function shot(page, name) {
  const png = await page.screenshot();
  for (const q of [70, 55, 40]) {
    const jpg = await sharp(png).resize({ width: Math.min(420, page.viewportSize().width) }).jpeg({ quality: q }).toBuffer();
    if (jpg.length < 150_000) { writeFileSync(join(here, `${label}-${name}.jpg`), jpg); return `${label}-${name}.jpg`; }
  }
}

const bar = (page) => page.evaluate(() => {
  const el = document.querySelector("[data-checkout-bar]");
  if (!el) return null;
  const button = el.querySelector("button");
  return { top: Math.round(el.getBoundingClientRect().top), total: el.querySelector("p")?.textContent + " " + el.querySelectorAll("p")[1]?.textContent,
    label: button?.textContent?.trim(), disabled: !!button?.disabled, owner: document.documentElement.getAttribute("data-bottom-bar") };
});

for (const id of wanted) {
  const c = configs[id];
  const prefix = c.lang === "sw" ? "/sw" : "";
  const context = await browser.newContext({ viewport: { width: c.width, height: c.height }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 1, reducedMotion: c.reduce ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const r = { id, label };
  try {
    /* ------------------------------------------------------------ checkout */
    await page.goto(base + prefix + "/track-order");
    // First visit: answer the one-time language chooser so it doesn't cover the page.
    const gate = page.getByRole("button", { name: c.lang === "sw" ? /endelea kwa kiswahili/i : /continue in english/i });
    await gate.first().waitFor({ timeout: 5000 }).then(() => gate.first().tap()).catch(() => {});
    await sleep(600);
    await page.evaluate(() => localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-D02", quantity: 1 }])));
    await page.goto(base + prefix + "/checkout");
    await page.waitForSelector("[data-checkout-bar]", { timeout: 20000 });
    await sleep(1500);
    r.checkoutStart = await bar(page);
    r.checkoutStartShot = await shot(page, `${id}-checkout-start`);
    // Tap the bar with Details empty.
    await page.locator("[data-checkout-bar] button").tap({ force: true, timeout: 3000 }).catch(() => {});
    await sleep(700);
    r.barTapFocus = await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
    // Fill Details, continue with the in-card button (present on both builds).
    await page.locator("#fullName").fill("Flow Audit");
    await page.locator("#phone").fill("0712884210");
    const cont = page.locator("#step-1").getByRole("button", { name: copy[c.lang].cont, exact: true });
    await cont.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(300);
    await cont.tap();
    await sleep(1500);
    r.deliveryOpen = await bar(page);
    r.areaOffered = await page.evaluate(() => ({ expanded: document.getElementById("zoneSlug")?.getAttribute("aria-expanded"),
      focus: document.activeElement?.id, listVisible: !!document.querySelector("[role=listbox]")?.getClientRects().length }));
    r.deliveryShot = await shot(page, `${id}-checkout-delivery`);
    // Pick the first real area.
    if (r.areaOffered.expanded !== "true") await page.locator("#zoneSlug").tap();
    await page.locator("[role=listbox] [role=option]").nth(1).tap();
    await sleep(1200);
    r.areaChosen = await bar(page);
    // Time picker: nothing pre-selected, then open the first period with its row just above the bar.
    r.timeBefore = await page.evaluate(() => ({
      checked: document.querySelectorAll('[role=radiogroup] [role=radio][aria-checked="true"]').length,
      sent: document.querySelector('input[type=hidden][name=instructions]')?.value ?? null }));
    const period = page.locator('button[aria-controls$="-panel"]').first();
    await period.scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const row = document.querySelector('button[aria-controls$="-panel"]').getBoundingClientRect();
      const top = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect().top ?? innerHeight;
      window.scrollBy({ top: row.bottom - (top - 16), behavior: "instant" });
    });
    await sleep(400);
    await period.tap();
    await sleep(1400);
    r.timeOpen = await page.evaluate(() => {
      const panel = document.querySelector('[id$="-panel"]:not([hidden])')?.getBoundingClientRect();
      const row = document.querySelector('button[aria-controls$="-panel"]').getBoundingClientRect();
      const barTop = document.querySelector("[data-checkout-bar]")?.getBoundingClientRect().top ?? innerHeight;
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      return { panelBottom: Math.round(panel?.bottom ?? -1), barTop: Math.round(barTop), clearance: Math.round(barTop - (panel?.bottom ?? 0)),
        rowTop: Math.round(row.top), headerBottom: Math.round(header),
        checked: document.querySelectorAll('[role=radiogroup] [role=radio][aria-checked="true"]').length };
    });
    r.timeShot = await shot(page, `${id}-checkout-time`);

    /* --------------------------------------------------------- track order */
    await page.goto(base + prefix + "/track-order");
    await page.waitForSelector("#order-number");
    await sleep(1200);
    r.track = await page.evaluate(() => {
      const dock = document.querySelector('[data-qa="mobile-dock"]');
      const dockTop = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect().top : innerHeight;
      const box = (sel) => document.querySelector(sel)?.getBoundingClientRect();
      const badge = [...document.querySelectorAll("header span")].find(s => /tracking|ufuatiliaji/i.test(s.textContent));
      const help = document.querySelector("#track-order-help a");
      return { dockTop: Math.round(dockTop), orderBottom: Math.round(box("#order-number").bottom), phoneBottom: Math.round(box("#phone").bottom),
        bothAboveDock: box("#order-number").bottom <= dockTop && box("#phone").bottom <= dockTop,
        badgeVisible: !!badge && badge.getClientRects().length > 0,
        helpLink: help ? { text: help.textContent, href: help.getAttribute("href") } : null };
    });
    r.trackShot = await shot(page, `${id}-track-start`);
    await page.locator("#order-number").fill("JU-999999");
    await page.locator("#phone").fill("0712884210");
    // Like a person: bring the button clear of the dock first, then tap it.
    const submit = page.locator('form button[type="submit"]');
    await submit.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await sleep(300);
    await submit.tap();
    await page.waitForSelector("#track-error", { timeout: 20000 });
    await sleep(1200);
    r.trackError = await page.evaluate(() => {
      const err = document.querySelector("#track-error").parentElement.getBoundingClientRect();
      const dock = document.querySelector('[data-qa="mobile-dock"]');
      const dockTop = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect().top : innerHeight;
      const retry = [...document.querySelectorAll("#track-error ~ div button, #track-error ~ div a")].map(b => b.textContent.trim());
      return { message: document.querySelector("#track-error").textContent, errorTop: Math.round(err.top), errorBottom: Math.round(err.bottom),
        dockTop: Math.round(dockTop), inView: err.top >= 0 && err.bottom <= dockTop, actions: retry };
    });
    r.trackErrorShot = await shot(page, `${id}-track-error`);
    const retry = page.locator("#track-error ~ div button").first();
    if (await retry.count()) {
      await retry.tap();
      await sleep(600);
      r.retryFocus = await page.evaluate(() => ({ id: document.activeElement?.id,
        selected: document.activeElement?.selectionEnd - document.activeElement?.selectionStart }));
    }
  } catch (e) { r.error = e.message.split("\n")[0]; }
  results.push(r);
  console.log(JSON.stringify(r));
  await context.close();
}
writeFileSync(join(here, `results-${label}.json`), JSON.stringify(results, null, 1));
await browser.close();
