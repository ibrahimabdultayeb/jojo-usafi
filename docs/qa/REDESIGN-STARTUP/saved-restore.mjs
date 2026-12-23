import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3402", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const key = "jojo-usafi.cart.v1";
const grid = "[data-shop-grid]:not([inert] *) > [data-family]";
const options = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, serviceWorkers: "block" };

async function check(browser, lang) {
  const prefix = lang === "sw" ? "/sw" : "";
  const shop = origin + prefix + "/shop";
  const errors = [];
  const scripts = Promise.withResolvers(), shelf = Promise.withResolvers();
  let requests = 0;
  async function route(r) {
    const req = r.request();
    const url = new URL(req.url());
    if (![origin, db].includes(url.origin)) return r.abort();
    if (req.resourceType() === "script") await scripts.promise;
    if (url.pathname === "/api/shelf" && url.searchParams.get("mode") === "packs") {
      if (++requests === 1) {
        await shelf.promise;
        return r.fulfill({ status: 503, json: { error: "Shelf unavailable" } });
      }
    }
    if (browser.browserType() === webkit && req.resourceType() === "document") {
      const response = await r.fetch({ maxRedirects: 0 });
      const headers = response.headers();
      headers["content-security-policy"] = headers["content-security-policy"].replace(/upgrade-insecure-requests;?/g, "");
      return r.fulfill({ response, headers });
    }
    return r.continue();
  }

  const plain = await browser.newPage({ ...options, javaScriptEnabled: false });
  let offPage, first;
  try {
    await plain.route("**/*", route);
    await plain.goto(shop);
    const cards = plain.locator(grid);
    assert.equal(await cards.count(), 12);
    first = await cards.evaluateAll(nodes => nodes.map(n => n.dataset.sku));
    const size = cards.locator('[role=group] a[aria-current=false]').first();
    const href = await size.getAttribute("href");
    assert.ok(href.startsWith(prefix + "/product/"));
    await size.click();
    await plain.waitForURL(origin + href);
    assert.equal(await plain.locator(".pdp-add-row").count(), 1);
    await plain.goto(shop + "?page=2");
    offPage = await cards.first().evaluate(n => ({ sku: n.dataset.sku, href: n.querySelector("a").getAttribute("href") }));
    assert.ok(!first.includes(offPage.sku));
  } finally { await plain.close(); }

  const page = await browser.newPage(options);
  try {
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", route);
    const seed = [{ sku: first[0], quantity: 2 }, { sku: offPage.sku, quantity: 1 }];
    await page.addInitScript(({ lang, key, seed }) => {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      localStorage.setItem(key, JSON.stringify(seed));
    }, { lang, key, seed });
    await page.goto(shop, { waitUntil: "commit" });
    const cards = page.locator(grid);
    const pending = cards.nth(1).locator("button[data-pending-add]");
    await pending.tap();
    assert.equal(await pending.evaluate(el => window.jojoPendingAdds.get(el)), 1);
    scripts.resolve();
    const saved = cards.first().locator('[data-open=true] span[aria-hidden=true]');
    await saved.waitFor();
    assert.equal(await saved.innerText(), "2");
    const add = cards.nth(2).locator('[data-open=false] > button[aria-busy=false]');
    await add.tap();
    const expected = [...seed, { sku: first[1], quantity: 1 }, { sku: first[2], quantity: 1 }];
    const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).length === 4, key);
    assert.deepEqual(await read(), expected);
    await page.locator('[data-qa-anchor=cart]:visible').first().tap();
    const dialog = page.locator("dialog[open]");
    await dialog.locator("[data-shelf=slow]").waitFor();
    assert.equal(await dialog.locator('.cart-drawer-summary, .cart-drawer-items, a[href$="/shop"]').count(), 0);
    shelf.resolve();
    const failed = dialog.locator("[data-shelf=failed]");
    await failed.waitFor();
    assert.equal(await dialog.locator('.cart-drawer-summary, .cart-drawer-items, a[href$="/shop"], [role=alert]').count(), 0);
    assert.deepEqual(await read(), expected);
    await failed.getByRole("button").click();
    await dialog.locator(".cart-drawer-summary").waitFor();
    assert.equal(await dialog.locator(".cart-drawer-items li").count(), 4);
    assert.equal(await dialog.locator('.cart-drawer-items a[href="' + offPage.href + '"]').count(), 1);
    assert.equal(requests, 2);
    assert.deepEqual(await read(), expected);
    await page.goBack({ waitUntil: "commit" });
    await dialog.waitFor({ state: "detached" });
    assert.notEqual(await page.evaluate(() => document.documentElement.style.overflowY), "hidden");
    assert.deepEqual(errors, []);
    console.log("PASS", browser.browserType().name(), lang, "12 cards, no-JS sizes, saved, queued, ordinary, retry", offPage.sku);
  } finally {
    scripts.resolve();
    shelf.resolve();
    await page.close();
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const lang of ["en", "sw"]) await check(browser, lang);
  } finally { await browser.close(); }
}
