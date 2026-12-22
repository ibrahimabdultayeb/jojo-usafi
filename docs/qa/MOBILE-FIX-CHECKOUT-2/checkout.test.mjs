// Run with the local Supabase environment and the production server on port 3404.
// node --test docs/qa/MOBILE-FIX-CHECKOUT-2/checkout.test.mjs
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

async function checkout(t, locale, width = 360, height = 640) {
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, ""), db);
  const response = await fetch(site, { redirect: "error" });
  assert.ok(response.headers.get("content-security-policy")?.includes(db));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: site, viewport: { width, height },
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


const panel = '[data-qa-anchor="checkout-recovery"]';
async function delivery(page) {
  await page.locator("#fullName").fill("Local Test");
  await page.locator("#phone").fill("0712000000");
  await page.locator(action).tap();
  await page.locator("#zoneSlug-options [role=option]").first().waitFor();
}

async function fillAddress(page) {
  await page.locator("#zoneSlug-options [role=option]").first().tap();
  await page.locator("#address").fill("Local test road");
  await page.locator("#address").blur();
  await page.waitForFunction(() => !document.querySelector("#zoneSlug").disabled);
}

for (const locale of ["en", "sw"]) {
  const retry = locale === "en" ? "Try Again" : "Jaribu Tena";
  test(locale + " – a failed area check retries the quote without advancing or placing", async t => {
    const page = await checkout(t, locale);
    await delivery(page);
    await page.context().setOffline(true);
    await fillAddress(page);
    await page.locator("#delivery-check-error").waitFor();
    assert.equal(await page.locator(action).innerText(), retry);
    await page.locator(action).tap();
    await page.locator("#delivery-check-error").waitFor();
    assert.ok(await page.locator("#address").isVisible());
    await page.context().setOffline(false);
    await page.waitForFunction(label => document.querySelector("[data-checkout-bar] button")?.innerText === label,
      locale === "en" ? "Continue To Payment" : "Endelea Kwa Malipo");
    assert.equal(await page.locator("#delivery-check-error").count(), 0);
    assert.equal(await page.locator("#address").inputValue(), "Local test road");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("jojo.checkout-attempt.v1")), null);
  });

  test(locale + " – reconnect and manual retry only send the same submitted key", async t => {
    const page = await checkout(t, locale);
    await delivery(page);
    await fillAddress(page);
    await page.locator(action).tap();
    await page.locator("#step-3 input:checked").waitFor({ state: "visible" });
    const summary = await page.locator("[data-checkout-bar]").innerText();
    const requests = [];
    let release;
    const delayed = new Promise(resolve => { release = resolve; });
    // Deny every POST from this point, including the recovery. No database writes.
    await page.route("**/*", async route => {
      if (route.request().method() !== "POST") return route.fallback();
      requests.push(route.request().postData());
      if (requests.length === 1) await delayed;
      return route.abort("internetdisconnected");
    });
    await page.context().setOffline(true);
    await page.locator(action).tap();
    const recovery = page.locator(panel);
    await recovery.waitFor();
    const key = await page.evaluate(() => JSON.parse(sessionStorage.getItem("jojo.checkout-attempt.v1")).key);
    assert.equal(await recovery.locator("button").count(), 1);
    assert.equal(await recovery.locator("button").innerText(), retry);
    assert.ok(summary.includes(await recovery.locator('[data-qa-anchor="submitted-total"]').innerText()));
    assert.equal(await page.locator("[data-checkout-bar]").count(), 0);
    const next = () => page.waitForRequest(req => req.method() === "POST" && req.postData()?.includes(key));
    await Promise.all([next(), page.context().setOffline(false)]);
    try {
      await recovery.locator("h1 .action-spinner").waitFor();
      assert.equal(await recovery.locator("button").count(), 0);
      assert.equal(await recovery.locator('[role="status"] p').count(), 0);
      assert.ok(summary.includes(await recovery.locator('[data-qa-anchor="submitted-total"]').innerText()));
    } finally {
      release();
    }
    await recovery.locator("button").waitFor();
    await Promise.all([next(), recovery.locator("button").tap()]);
    assert.equal(requests.length, 2);
    await recovery.locator("button").waitFor();
    await page.goBack({ waitUntil: "commit" });
    await page.waitForURL("**/checkout#step-2");
    await recovery.waitFor();
    assert.equal(await page.locator("#checkout-form").count(), 0);
    assert.equal(requests.length, 2);

    // The saved submission takes priority over the older step on reload.
    await Promise.all([next(), page.reload()]);
    await recovery.locator("button").waitFor();
    assert.equal(await page.locator(action).count(), 0);
    assert.ok(summary.includes(await recovery.locator('[data-qa-anchor="submitted-total"]').innerText()));
    assert.equal(requests.length, 3);
    assert.ok(requests.every(body => body.includes(key)));
  });
}

test("tablet rotations keep each step or its focused field below the header", async t => {
  const page = await checkout(t, "en", 768, 1024);
  async function rotate(selector) {
    for (const [width, height] of [[1024, 768], [768, 1024]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(420);
      assert.ok(await page.locator(selector).evaluate(el => {
        const r = el.getBoundingClientRect();
        const header = document.querySelector("header").getBoundingClientRect();
        const bar = document.querySelector("[data-checkout-bar]").getBoundingClientRect();
        const label = el.labels?.[0]?.getBoundingClientRect();
        if (label && label.top < header.bottom) return false;
        return r.height > 0 && r.top >= header.bottom && r.bottom <= (bar.height ? bar.top : innerHeight);
      }), selector + " at " + width);
    }
  }
  await page.locator("#phone").focus();
  await rotate("#phone");
  await delivery(page);
  await fillAddress(page);
  await page.locator("#address").focus();
  await rotate("#address");
  await page.locator(action).tap();
  await page.locator("#step-3 input:checked").waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  await rotate("#step-3");
  assert.equal(await page.locator("#phone").inputValue(), "0712000000");
  assert.equal(await page.locator("#address").inputValue(), "Local test road");
  assert.ok(await page.locator("select[name=zoneSlug]").inputValue());

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.evaluate(() => {
    window.dispatchEvent(new WheelEvent("wheel", { deltaY: -120 }));
    window.scrollTo({ top: 140, behavior: "instant" });
  });
  await page.waitForTimeout(450);
  assert.ok(Math.abs(await page.evaluate(() => scrollY) - 140) < 3);
});
