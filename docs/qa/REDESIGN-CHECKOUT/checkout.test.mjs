// On the local production build only. No order submission is allowed.
import { chromium } from "playwright";
import assert from "node:assert/strict";
import test from "node:test";

const site = process.env.CHECKOUT_QA_PORT === "3405" ? "http://127.0.0.1:3405" : "http://127.0.0.1:3406";
const db = "http://127.0.0.1:54321";
const bar = "[data-checkout-bar]";
const action = bar + " button";

async function start(t, lang, width, hold) {
  assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
  const response = await fetch(site, { redirect: "error" });
  assert.ok(response.headers.get("content-security-policy")?.includes(db));
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    baseURL: site, viewport: { width, height: width === 390 ? 844 : 1024 },
    isMobile: true, hasTouch: true, reducedMotion: "reduce", serviceWorkers: "block",
  });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => {
    const u = new URL(route.request().url());
    const image = u.pathname === "/_next/image" && u.searchParams.get("url");
    if (![site, db].includes(u.origin) || (image && ![site, db].includes(new URL(image, site).origin))) return route.abort();
    if (route.request().method() === "POST" && route.request().postData()?.includes("attemptKey")) return route.abort();
    return route.continue();
  });
  await page.addInitScript(locale => {
    if (!sessionStorage.getItem("jojo-usafi.locale.applied.v1")) {
      localStorage.setItem("jojo-usafi.locale.v1", locale);
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
      localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-A02", quantity: 1 }]));
    }
    window.addEventListener("submit", event => {
      if (event.target.id !== "checkout-form") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      sessionStorage.setItem("unexpectedSubmit", "yes");
    }, true);
  }, lang);
  if (hold) {
    await page.route(site + "/api/shelf?mode=packs&*", async route => {
      assert.deepEqual(new URL(route.request().url()).searchParams.getAll("sku"), ["EP01-A02"]);
      await hold;
      await route.fallback();
    });
  }
  await page.goto((lang === "sw" ? "/sw" : "") + "/cart");
  if (hold) await page.locator("main .section-loader").waitFor();
  else await page.locator(bar + " a").waitFor();
  return page;
}

// Wait for the streamed shell to give way to the one hydrated form.
async function ready(page) {
  await page.waitForFunction(() => document.querySelectorAll("#checkout-form").length === 1 &&
    document.querySelector("[data-checkout-bar] button")?.offsetHeight > 0);
}

async function details(page) {
  await page.locator(bar + " a").tap();
  await ready(page);
  await page.fill("#fullName", "Local Checkout");
  await page.fill("#phone", "0712000000");
}

async function delivery(page) {
  await page.locator(action).tap();
  await page.locator("#zoneSlug-options [role=option]").first().tap();
  await page.fill("#address", "Local test street");
  await page.locator("#address").blur();
  await page.waitForFunction(() => !document.querySelector("#zoneSlug").disabled);
}

for (const lang of ["en", "sw"]) {
  test("T5 with one action, both edits and no submission in " + lang, async t => {
    const page = await start(t, lang, 768);
    await details(page);
    await delivery(page);
    const labels = lang === "en" ? ["Continue To Delivery", "Continue To Payment", "Place Order"]
      : ["Endelea Kwa Usafirishaji", "Endelea Kwa Malipo", "Weka Agizo"];
    const button = page.locator(action);
    await button.tap();
    for (const edit of [2, 1]) {
      await page.locator("#step-" + edit + " .checkout-done button").tap();
      await page.fill(edit === 2 ? "#address" : "#fullName", edit === 2 ? "Local updated street" : "Updated name");
      for (let step = edit; step <= 3; step++) {
        await page.locator('[data-checkout-step="' + step + '"]').waitFor();
        assert.equal(await page.locator(action + ":visible").count(), 1);
        assert.equal(await page.locator("#checkout-form button:visible").filter({ hasText: labels[step - 1] }).count(), 0);
        assert.equal(await button.innerText(), labels[step - 1]);
        if (step !== 3) await button.tap();
      }
    }
    assert.equal(await page.inputValue("#address"), "Local updated street");
    assert.equal(await page.inputValue("#fullName"), "Updated name");
    assert.equal(await page.evaluate(() => sessionStorage.getItem("unexpectedSubmit")), null);
  });
}

async function cartPanels(page) {
  for (const panel of ["menu", "cart"]) {
    await page.locator("[data-qa-anchor=" + panel + "]:visible").first().tap();
    await page.waitForFunction(id => history.state?.jojoPanel?.panel === id &&
      document.documentElement.style.overflow === "hidden", panel);
    await page.goBack({ waitUntil: "commit" });
    await page.waitForFunction(() => !history.state?.jojoPanel && document.documentElement.style.overflow !== "hidden");
    assert.equal(page.url(), site + "/cart");
  }
}

test("Loaded cart panels release scroll on a tablet", async t => {
  await cartPanels(await start(t, "en", 768));
});

test("Cart panels release scroll. Switching language keeps every checkout step and Back history", async t => {
  // The phone dock owns the bottom while saved prices load. The checkout
  // action takes its place as soon as the lines have been resolved.
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const page = await start(t, "en", 390, hold);
  const dock = page.locator('[data-qa="mobile-dock"]');
  try {
    await dock.locator(".cart-count-feedback").waitFor();
    assert.equal(await dock.locator(".cart-count-feedback").innerText(), "1");
    await cartPanels(page);
    assert.equal(await page.locator(bar).count(), 0);
    assert.equal(await page.locator("main .section-loader").count(), 1);
  } finally { release(); }
  await page.locator(bar + " a").waitFor();
  await dock.waitFor({ state: "hidden" });
  assert.equal(await page.locator(".cart-name").count(), 1);
  await details(page);
  const fields = ["#fullName", "#address", "#step-3 input:checked"];
  for (const [index, lang] of ["sw", "en", "sw"].entries()) {
    if (index === 1) await delivery(page);
    if (index === 2) {
      await page.locator(action).tap();
      await page.locator("#step-3 input").last().tap();
    }
    const field = page.locator(fields[index]);
    await field.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.locator(".checkout-header [lang=" + lang + "]:visible").tap();
    await page.waitForURL(site + (lang === "sw" ? "/sw" : "") + "/checkout" + (index ? "#step-" + (index + 1) : ""));
    await ready(page);
    await field.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const box = await field.boundingBox();
    assert.ok(box.y + box.height > 56 && box.y < (await page.locator(bar).boundingBox()).y);
    assert.equal(await page.inputValue("#phone"), "0712000000");
    if (index) assert.equal(await page.inputValue("#address"), "Local test street");
    if (index === 2) assert.ok(await page.locator("#step-3 input").last().isChecked());
  }
  for (const step of [2, 1, 0]) {
    await page.goBack({ waitUntil: "commit" });
    await page.waitForURL(site + ["/cart", "/sw/checkout", "/sw/checkout#step-2"][step]);
    if (step) {
      await ready(page);
      await page.locator(fields[step - 1]).waitFor();
    }
  }
  for (const field of fields) {
    await page.goForward({ waitUntil: "commit" });
    await ready(page);
    await page.locator(field).waitFor();
    assert.equal(await page.inputValue("#phone"), "0712000000");
  }
});
