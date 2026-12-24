// With Use-LocalSupabase.ps1 loaded and the local production server on 3405,
// run node docs/qa/MOBILE-FIX-BACK/check.mjs [chromium|webkit].
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:" + (process.env.JOJO_QA_PORT ?? "3405");
const database = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, database, "Local Supabase required");

const sizes = [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900]];
const paths = {
  home: "",
  shop: "/shop?brand=multix&sort=price-asc",
  product: "/product/multix-multipurpose-detergent-lemon-fresh-5lt",
};
const trigger = {
  menu: "[data-qa-anchor=menu]",
  cart: "[data-qa-anchor=cart]",
  search: "[data-qa-anchor=search-toggle]",
  filter: "main button[aria-haspopup=dialog]",
  photo: "button.cursor-zoom-in",
};
const overlays = 'dialog[open], [aria-modal="true"]';

async function setup(page, locale, engine) {
  await page.route("**/*", async route => {
    const request = route.request();
    if (![origin, database].includes(new URL(request.url()).origin)) return route.abort();
    if (engine === webkit && request.resourceType() === "document") {
      // WebKit upgrades the loopback HTTP address even though it has no TLS listener.
      const response = await route.fetch({ maxRedirects: 0 });
      const headers = response.headers();
      const csp = headers["content-security-policy"];
      if (csp) headers["content-security-policy"] = csp.replace(/upgrade-insecure-requests;?/g, "");
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await page.addInitScript(lang => {
    if (!localStorage.getItem("jojo-usafi.locale.v1")) {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([
        { sku: "EP01-A02", quantity: 1 }, { sku: "EP05-A03", quantity: 1 },
      ]));
    }
  }, locale);
}

const sample = page => page.evaluate(() => ({
  url: location.href, x: scrollX, y: scrollY,
  cart: localStorage.getItem("jojo-usafi.cart.v1"),
  page: history.state?.testPage, next: history.state?.__NA,
}));

// With a classic scrollbar WebKit may keep it visible to preserve breakpoints.
// Both locks suspend scroll anchoring. checkPanel also challenges the lock
// with real wheel and keyboard input and asserts the page has not moved.
function panelActive(id) {
  const root = document.documentElement;
  if (history.state?.jojoPanel?.panel !== id || root.style.overflowAnchor !== "none") return false;
  // A scrollbar that takes up space stays (owner, 24 Dec). Overlay scrollbars are hidden.
  const gutter = innerWidth - root.getBoundingClientRect().width;
  return (root.style.overflowY === "hidden") !== gutter > 0;
}

async function back(page) {
  await page.goBack({ waitUntil: "commit" });
  await page.waitForFunction(selector => !document.querySelector(selector) &&
    document.documentElement.style.overflowY !== "hidden" && document.documentElement.style.overflowAnchor !== "none" &&
    !history.state?.jojoPanel, overlays);
  await page.waitForTimeout(80);
}

async function translationPosition(page, route) {
  return page.evaluate(route => {
    const rail = document.querySelector(".showroom-shelf-rail");
    const tiles = document.querySelectorAll("[data-shop-grid]:not([inert] *) > [data-family]");
    const anchor = route === "home"
      ? Array.from(document.querySelectorAll(".showroom-shelf-card")).find(card => card.getBoundingClientRect().right > 0)
      : route === "shop"
        ? tiles[Math.floor(tiles.length / 2)]
        : document.querySelector(".pdp-price");
    const bounds = anchor.getBoundingClientRect();
    return {
      item: anchor.querySelector("a")?.pathname.split("/").pop() ?? route,
      top: Math.round(bounds.top),
      visible: bounds.bottom > 60 && bounds.top < innerHeight,
      left: rail?.scrollLeft ?? 0,
      cart: localStorage.getItem("jojo-usafi.cart.v1"),
      query: location.search,
    };
  }, route);
}

// A page action can temporarily own the dock at the sampled scroll offset.
// Exercise the same panel directly there without moving the underlying product.
async function openAtOffset(page, panel) {
  const buttons = page.locator(trigger[panel]);
  const visible = buttons.filter({ visible: true });
  await (await visible.count() ? visible : buttons).first().evaluate(el => el.click());
}

async function checkLanguages(page, route, locale) {
  await page.evaluate(route => {
    const rail = document.querySelector(".showroom-shelf-rail");
    const tiles = document.querySelectorAll("[data-shop-grid]:not([inert] *) > [data-family]");
    const anchor = route === "home" ? rail : route === "shop"
      ? tiles[Math.floor(tiles.length / 2)]
      : document.querySelector(".pdp-price");
    scrollBy({ top: anchor.getBoundingClientRect().top - 120, behavior: "instant" });
    rail?.scrollTo({ left: 420, behavior: "instant" });
  }, route);
  await page.waitForTimeout(600);
  const offsets = [];
  for (const returning of [false, true]) {
    const width = page.viewportSize().width;
    const menu = returning || width < 600;
    const dest = returning ? locale : locale === "en" ? "sw" : "en";
    const expected = (dest === "sw" ? "/sw" : "") + paths[route] || "/";
    const before = await translationPosition(page, route);
    assert.ok(before.visible, "Start on the intended item");
    if (menu) {
      await openAtOffset(page, "menu");
      await page.waitForFunction(() => history.state?.jojoPanel?.panel === "menu");
      await page.waitForTimeout(450);
    }
    if (menu && width < 1024) {
      await page.locator("[data-choose-language]").click();
      await page.waitForFunction(() => history.state?.jojoPanel?.panel === "language");
    }
    const location = !menu ? "bar" : width < 1024 ? "chooser" : "menu";
    const button = page.locator(`[data-language-switch=${location}] button[lang=${dest}]:visible`);
    await button.first().evaluate(el => el.click());
    await page.waitForURL(origin + expected, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !sessionStorage.getItem("jojo-usafi.language-position.v1"));
    if (menu) {
      await page.waitForFunction(() => history.state?.jojoPanel?.panel === "menu");
      await back(page);
    }
    await page.waitForTimeout(1000);
    const after = await translationPosition(page, route);
    assert.equal(after.cart, before.cart);
    assert.equal(after.query, before.query);
    assert.equal(after.item, before.item);
    assert.ok(after.visible, JSON.stringify({ before, after }));
    assert.ok(Math.abs(after.left - before.left) < 12);
    offsets.push(after.top - before.top);
  }
  return offsets;
}

async function checkDock(page) {
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  const buttons = page.locator('[data-qa="mobile-dock"] button');
  for (const button of [buttons.first(), buttons.last()]) {
    await button.waitFor();
    await button.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => history.state?.jojoPanel);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !history.state?.jojoPanel &&
      document.documentElement.style.overflowY !== "hidden" && document.documentElement.style.overflowAnchor !== "none");
    await page.waitForTimeout(240);
    assert.ok(await button.evaluate(el => document.activeElement === el), "Dock lost focus");
  }
}

async function checkPanel(page, panel, first) {
  const before = await sample(page);
  const depth = await page.evaluate(() => history.length);
  // Keep the underlying scroll position, even for a trigger above the viewport.
  await openAtOffset(page, panel);
  await page.waitForFunction(panelActive, panel);
  if (panel === "search") {
    const draft = page.locator("form[aria-modal] input");
    await draft.fill("multix");
    assert.equal(await draft.inputValue(), "multix");
  }
  await page.mouse.move(5, 6);
  await page.mouse.wheel(0, 450);
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(100);
  assert.deepEqual(await sample(page), before, panel + " moved the page");
  assert.equal(await page.evaluate(() => history.length), depth + Number(first));
  await back(page);
  assert.deepEqual(await sample(page), before, panel + " changed the page on Back");
  if (panel === "search") {
    await checkHeaderSearch(page, new URL(before.url).searchParams.get("q") ?? "");
  }
}

async function checkHeaderSearch(page, expected) {
  const input = page.locator("form[data-qa-anchor=search] input");
  assert.equal(await input.inputValue(), expected);
  if (page.viewportSize().width < 1024) {
    const toggle = page.locator("header [data-qa-anchor=search-toggle]");
    assert.equal(await toggle.innerText(), expected || await input.getAttribute("placeholder"));
  }
}

async function checkResultsBack(page, locale) {
  const prefix = locale === "sw" ? "/sw" : "";
  const query = "chap chap";
  const results = origin + prefix + "/shop?q=" + encodeURIComponent(query);
  const response = await page.goto(results, { waitUntil: "domcontentloaded" });
  assert.equal(response.status(), 200);
  const card = page.locator("[data-shop-grid]:not([inert] *) > [data-family]").first();
  await card.waitFor();
  // Wait for one hydrated header on the new document before reading its field.
  await page.waitForFunction(() => document.querySelector("header .cart-count-feedback") &&
    document.querySelectorAll("form[data-qa-anchor=search] input").length === 1);
  await checkHeaderSearch(page, query);

  // Discard the same draft over a non-empty query as well as on unsearched pages.
  if (page.viewportSize().width < 1024) await checkPanel(page, "search", true);
  await page.locator(trigger.cart).filter({ visible: true }).first().click();
  await page.locator('.slide-over-panel a[href$="/cart"]:visible').first().click();
  await page.waitForURL(origin + prefix + "/cart");
  await page.locator('main a[href$="/checkout"]:visible, [data-checkout-bar] a:visible').first().waitFor();
  await checkHeaderSearch(page, "");

  await back(page);
  await page.waitForURL(url => url.pathname === prefix + "/shop" && url.searchParams.get("q") === query);
  await card.waitFor();
  await checkHeaderSearch(page, query);
}

async function checkHistory(page, locale) {
  const prefix = locale === "sw" ? "/sw" : "";
  const active = id => page.waitForFunction(panelActive, id);
  await openAtOffset(page, "menu");
  await active("menu");
  const depth = await page.evaluate(() => history.length);
  await page.locator(".slide-over-panel .nav-search-trigger").click();
  await active("search");
  assert.equal(await page.evaluate(() => history.length), depth);
  await back(page);
  await page.goForward({ waitUntil: "commit" });
  await active("search");
  await back(page);
  await openAtOffset(page, "cart");
  await active("cart");
  assert.equal(await page.evaluate(() => history.length), depth);
  await back(page);
  await page.goForward({ waitUntil: "commit" });
  await active("cart");
  await page.reload({ waitUntil: "domcontentloaded" });
  await active("cart");
  assert.equal(await page.evaluate(() => history.length), depth);
  await back(page);
  await openAtOffset(page, "menu");
  await active("menu");
  const shop = prefix + "/shop";
  await page.locator(`dialog[open] a[href="${shop}"]`).first().click();
  await page.waitForURL(origin + shop);
  await page.goBack({ waitUntil: "commit" });
  await page.waitForURL(origin + (prefix || "/"));
  await page.waitForFunction(selector => !document.querySelector(selector) && !history.state?.jojoPanel, overlays);
}

async function visit(browser, engine, route, locale, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, serviceWorkers: "block" });
  const path = (locale === "sw" ? "/sw" : "") + paths[route] || "/";
  page.setDefaultTimeout(10000);
  try {
    await setup(page, locale, engine);
    const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    await page.waitForFunction(() => sessionStorage.getItem("jojo-usafi.locale.applied.v1"));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      history.replaceState({ ...history.state, testPage: "direct" }, "");
      window.scrollTo({ top: Math.floor((document.documentElement.scrollHeight - innerHeight) / 2), behavior: "instant" });
    });
    await page.waitForTimeout(450);
    assert.ok((await sample(page)).y > 0, "Need a scrollable page");
    const panels = ["menu", "cart"];
    if (width < 1024) {
      panels.push("search");
      if (route === "shop") panels.push("filter");
      if (route === "product") panels.push("photo");
    }
    for (const panel of panels) await checkPanel(page, panel, panel === "menu");

    // The second Back must reach a real previous entry with Next state intact.
    await page.evaluate(() => {
      const url = new URL(location.href);
      url.searchParams.set("visit", "second");
      history.pushState({ ...history.state, testPage: "second" }, "", url);
    });
    await checkPanel(page, "cart", true);
    await page.goBack({ waitUntil: "commit" });
    await page.waitForURL(origin + path);
    assert.equal((await sample(page)).page, "direct");
    await page.waitForTimeout(450);
    if (width <= 390 && route !== "product") await checkDock(page);
    const offsets = await checkLanguages(page, route, locale);
    if (width === 390 && route === "home") await checkHistory(page, locale);
    if (route === "shop") await checkResultsBack(page, locale);
    console.log("PASS", engine.name(), width, locale, route, panels.join(","), offsets);
  } finally {
    await page.close();
  }
}

for (const engine of [chromium, webkit]) {
  if (process.argv[2] && process.argv[2] !== engine.name()) continue;
  const browser = await engine.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  const cases = [];
  for (const [width, height] of sizes) {
    for (const locale of ["en", "sw"]) {
      for (const route of Object.keys(paths)) if (!process.argv[3] || process.argv[3] === route) cases.push([route, locale, width, height]);
    }
  }
  async function worker() {
    while (cases.length) {
      const args = cases.shift();
      try {
        await visit(browser, engine, ...args);
      } catch (error) {
        console.error(engine.name(), args, error);
        process.exitCode = 1;
      }
    }
  }
  try {
    await Promise.all([worker(), worker(), worker()]);
  } finally {
    await browser.close();
  }
}
