// Run with the local Supabase environment and the production server on port 3404.
// node --test docs/qa/MOBILE-FIX-CHECKOUT-1/checkout.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";

const site = "http://127.0.0.1:3404";
const db = "http://127.0.0.1:54321";
const action = "[data-checkout-bar] button";

// Wait for the streamed checkout shell to be replaced by the hydrated form.
async function ready(page) {
  await page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1 &&
    document.querySelector("[data-checkout-bar] button")?.offsetHeight > 0);
}

async function checkout(t, locale) {
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, ""), db);
  const response = await fetch(site, { redirect: "error" });
  assert.ok(response.headers.get("content-security-policy")?.includes(db));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: site, viewport: { width: 320, height: 568 },
    isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block",
  });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    const img = url.pathname === "/_next/image" && url.searchParams.get("url");
    return [site, db].includes(url.origin) && (!img || [site, db].includes(new URL(img, site).origin))
      ? route.continue() : route.abort();
  });
  await page.addInitScript(lang => {
    localStorage.setItem("jojo-usafi.locale.v1", lang);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    // These tests never place an order. Make any final submission invalid on the server.
    document.addEventListener("formdata", event => {
      if (event.target.id === "checkout-form") event.formData.set("phone", "invalid");
    }, true);
  }, locale);
  const path = locale === "sw" ? "/sw" : "";
  await page.goto(path + "/shop");
  await page.locator(".product-tile button").first().tap();
  await page.locator(".cart-count-feedback").filter({ hasText: "1" }).first().waitFor({ state: "attached" });
  await page.goto(path + "/cart");
  await page.goto(path + "/checkout");
  await ready(page);
  return page;
}

for (const locale of ["en", "sw"]) {
  test("Contact errors and delivery area keyboard selection in " + locale, async t => {
    const page = await checkout(t, locale);
    await page.locator("#phone").fill("12345");
    await page.locator("#email").fill("bad");
    await page.locator(action).tap();
    await page.locator("#fullName-error").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "fullName");
    assert.equal(await page.locator("#phone").getAttribute("aria-describedby"), "phone-error");
    assert.match(await page.locator("#phone-error").innerText(), locale === "en" ? /Tanzanian/ : /Tanzania/);
    await page.locator("#fullName").fill("Local Checkout");
    await page.locator("#email").fill("");
    await page.locator("#phone").fill("0712 884 210");
    assert.equal(await page.locator('[aria-invalid=true]').count(), 0);
    await page.locator(action).tap();
    const area = page.locator("#zoneSlug");
    const options = page.locator("#zoneSlug-options [role=option]");
    await options.first().waitFor();
    assert.ok((await area.boundingBox()).height >= 56);
    assert.equal(await area.evaluate(el => getComputedStyle(el).fontSize), "16px");
    assert.ok(await options.evaluateAll(rows => rows.every(row =>
      row.offsetHeight >= 44 && getComputedStyle(row).fontSize === "16px")));
    assert.ok(!(await options.allInnerTexts()).includes(await area.innerText()));
    await area.press("Escape");
    await page.locator("#zoneSlug-options").waitFor({ state: "detached" });
    await page.locator(action).tap();
    await page.locator("#zoneSlug-error").waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "zoneSlug");
    await area.press("ArrowDown");
    await area.press("Enter");
    await page.waitForFunction(() => !!document.querySelector("select[name=zoneSlug]")?.value);
    await page.locator("#address").fill("Local test street");
    await page.locator(action).tap();
    await page.locator("#step-3 input").first().waitFor({ state: "visible" });
    await page.locator(action).tap();
    await page.locator("#phone-error").waitFor();
    assert.equal(await page.locator("[data-qa-anchor=checkout-recovery]").count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement.id), "phone");
  });
}

test("Back, Forward, reload and a language change preserve an editable tab draft", async t => {
  const page = await checkout(t, "en");
  const name = page.locator("#fullName");
  const address = page.locator("#address");
  await name.fill("Local Checkout");
  await page.locator("#phone").fill("0712884210");
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => document.querySelector("#fullName")?.value === "Local Checkout");
  await page.locator(action).tap();
  await page.locator("#zoneSlug-options [role=option]").first().tap();
  await address.fill("Local street");
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => document.querySelector("#address")?.value === "Local street");
  await page.locator(action).tap();
  await page.locator("#step-3 input").first().waitFor({ state: "visible" });
  await page.reload();
  await ready(page);
  await page.locator("#step-3 input").first().waitFor({ state: "visible" });
  await page.goBack();
  await address.waitFor();
  await page.goBack();
  await name.waitFor();
  await page.goBack();
  assert.equal(new URL(page.url()).pathname, "/cart");
  await page.goForward();
  await ready(page);
  assert.equal(await name.inputValue(), "Local Checkout");
  await page.goForward();
  await address.waitFor();
  await page.goForward();
  await page.locator("#step-3 input").first().waitFor({ state: "visible" });
  await page.locator('[data-language-switch=bar] [lang=sw]:visible').first().tap();
  await page.waitForURL("**/sw/checkout#step-3");
  await ready(page);
  await page.locator("#step-3 input").first().waitFor({ state: "visible" });
  assert.equal(await address.inputValue(), "Local street");
  assert.equal(await page.evaluate(() => sessionStorage.getItem("jojo.checkout-attempt.v1")), null);
  await page.locator("#step-1 button[aria-label]:visible").first().tap();
  await page.waitForURL("**/sw/checkout");
  await ready(page);
  await name.waitFor();
  assert.equal(await name.inputValue(), "Local Checkout");
  await page.goBack();
  await page.waitForURL("**/cart");
});

test("a refreshed receipt is read-only and sends the matching phone only in a lookup POST", async t => {
  const page = await checkout(t, "en");
  const fixture = {
    name: "Local fixture", phone: "0712000998",
    order: {
      orderNumber: "TEST-RECEIPT", totalTzs: 5000, subtotalTzs: 4000, deliveryFeeTzs: 1000,
      zoneName: "Fixture", address: "Fixture street", paymentPreference: "cash_on_delivery",
      items: [{ sku: "TEST", name: "Fixture item", packSize: null, quantity: 1, lineTotal: 4000 }],
    },
  };
  await page.evaluate(receipt => {
    sessionStorage.setItem("jojo-usafi.receipt.v1", JSON.stringify(receipt));
    sessionStorage.removeItem("jojo-usafi.checkout-draft.v1");
    localStorage.removeItem("jojo-usafi.cart.v1");
    history.replaceState(history.state, "", "#received");
  }, fixture);
  await page.reload();
  const receipt = page.locator('[data-qa-anchor="checkout-confirmation"]');
  await receipt.waitFor();
  const heading = receipt.locator("h1");
  await page.waitForFunction(() => document.activeElement?.matches('[data-qa-anchor="checkout-confirmation"] h1'));
  assert.deepEqual(await heading.evaluate(el => {
    const style = getComputedStyle(el);
    return [style.outlineStyle, style.boxShadow];
  }), ["none", "none"]);
  const text = await receipt.innerText();
  assert.equal((text.match(/order received/gi) ?? []).length, 1);
  for (const value of [fixture.phone, fixture.order.orderNumber, "Fixture item"]) assert.ok(text.includes(value));
  await page.locator("#checkout-form").waitFor({ state: "detached" });
  const request = page.waitForRequest(req => req.method() === "POST" &&
    req.url().includes("/track-order") && req.postData()?.includes(fixture.phone));
  await receipt.locator('a[href*="track-order?order="]').tap();
  const post = await request;
  assert.equal(post.url().includes(fixture.phone), false);
  assert.equal(await page.locator("#phone").inputValue(), fixture.phone);
  assert.equal(await page.evaluate(phone => JSON.stringify(localStorage).includes(phone), fixture.phone), false);
});

test("an unresolved order keeps its key, its recovery panel and no Place Order", async t => {
  const page = await checkout(t, "en");
  const key = "11111111-1111-4111-8111-111111111111";
  await page.evaluate(key => {
    const intent = {
      cart: [{ sku: "TEST", quantity: 1 }], fullName: "Pending fixture", phone: "0712000000",
      email: "", zoneSlug: "fixture", address: "Fixture road", landmark: "", instructions: "",
      note: "", paymentPreference: "cash_on_delivery", locale: "en",
    };
    sessionStorage.setItem("jojo.checkout-attempt.v1", JSON.stringify({
      version: 1, key, intent, original: intent, status: "unresolved",
    }));
  }, key);
  await page.reload();
  await page.locator('[data-qa-anchor="checkout-recovery"]').waitFor();
  await page.locator("#checkout-form").waitFor({ state: "detached" });
  assert.equal(await page.locator(action).count(), 0);
  assert.equal(await page.locator('[data-qa-anchor="checkout-recover"]').innerText(), "Try Again");
  assert.equal(await page.evaluate(() => JSON.parse(sessionStorage.getItem("jojo.checkout-attempt.v1")).key), key);
});
