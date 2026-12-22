// Run against the local production build with the local Supabase helper loaded.
// node --test docs/qa/CHECKOUT-BAR-FIX/checkout.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { checkFooter } from "./footer-hit-test.mjs";

const app = "http://127.0.0.1:3404";
const db = "http://127.0.0.1:54321";
const bar = "[data-checkout-bar]";
const action = bar + " button";
const payment = { en: "Place Order", sw: "Weka Agizo" };

async function localCheckout(t, locale) {
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, ""), db);
  const response = await fetch(app, { redirect: "error" });
  assert.ok(response.headers.get("content-security-policy")?.includes(db));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: app, hasTouch: true, isMobile: true, serviceWorkers: "block",
    viewport: { width: 768, height: 1024 }, reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    const image = url.pathname === "/_next/image" && url.searchParams.get("url");
    const allowed = [app, db].includes(url.origin) && (!image || [app, db].includes(new URL(image, app).origin));
    return allowed ? route.continue() : route.abort();
  });
  await page.addInitScript(locale => {
    localStorage.setItem("jojo-usafi.locale.v1", locale);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    // Observing a submit is a failure. Never let this regression create an order.
    window.orderSubmits = 0;
    window.addEventListener("submit", event => {
      if (event.target.id === "checkout-form") {
        event.preventDefault();
        event.stopImmediatePropagation();
        window.orderSubmits++;
      }
    }, true);
  }, locale);
  const path = locale === "sw" ? "/sw" : "";
  await page.goto(path + "/shop");
  await page.locator(".product-tile button").first().tap();
  await page.locator(".cart-count-feedback").filter({ hasText: "1" }).first().waitFor({ state: "attached" });
  await page.goto(path + "/checkout");
  // Wait for the streamed form to replace the loading state before targeting a field.
  await page.waitForFunction(() =>
    document.querySelectorAll("#fullName").length === 1 &&
    document.querySelector("[data-checkout-bar] button")?.offsetHeight > 0);
  await page.locator("#fullName").fill("Local Regression");
  await page.locator("#phone").fill("0712000000");
  await page.locator(action).tap();
  await page.locator('[role="option"]:not([aria-selected="true"]):not([aria-disabled="true"])').first().tap();
  await page.locator("#address").fill("Local test street");
  await page.locator("#address").blur();
  await page.locator("select[name=zoneSlug]").evaluate(el => {
    if (!el.value) throw new Error("A delivery area is required");
  });
  await page.locator(action).tap();
  await page.locator("#step-3 input[type=radio]").first().waitFor({ state: "attached" });
  await page.waitForFunction(label => {
    const button = document.querySelector("[data-checkout-bar] button");
    return button?.innerText.trim() === label && !button.disabled;
  }, payment[locale]);
  return page;
}

test("T4 – the checkout action owns its area above every footer row", async t => {
  const page = await localCheckout(t, "en");
  await page.waitForTimeout(450);
  const button = page.locator(action);
  assert.ok(await button.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  }));
  assert.equal(await button.evaluate(el => el.form?.id), "checkout-form");
  await checkFooter(page, bar, true);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/cart");
  await checkFooter(page, bar, true);
});

for (const locale of ["en", "sw"]) {
  test("T5 – editing Details and Delivery keeps both actions in step (" + locale + ")", async t => {
    const page = await localCheckout(t, locale);
    const fixed = page.locator(action);
    const next = locale === "en"
      ? ["Continue To Delivery", "Continue To Payment"]
      : ["Endelea Kwa Usafirishaji", "Endelea Kwa Malipo"];
    for (const edit of [2, 1]) {
      await page.locator("#step-" + edit + " button[aria-label]:visible").first().tap();
      const field = page.locator(edit === 1 ? "#fullName" : "#address");
      await field.fill(edit === 1 ? "Local Updated" : "Local street updated");
      await field.blur();
      for (let step = edit; step <= 2; step++) {
        const inline = page.locator("#step-" + step + " button:visible").last();
        assert.equal((await inline.innerText()).trim(), next[step - 1]);
        assert.equal((await fixed.innerText()).trim(), next[step - 1]);
        await (edit === 2 || step === 1 ? fixed : inline).tap();
        await page.waitForTimeout(450);
        assert.equal(await page.evaluate(() => window.orderSubmits), 0);
      }
      assert.equal((await fixed.innerText()).trim(), payment[locale]);
    }
  });
}
