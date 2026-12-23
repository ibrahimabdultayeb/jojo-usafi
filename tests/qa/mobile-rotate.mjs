// Read-only storefront regression. Start the local production build on 3402 (or JOJO_QA_PORT) first.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const port = process.env.JOJO_QA_PORT ?? "3402";
assert.match(port, /^\d{1,5}$/);
const origin = `http://127.0.0.1:${port}`;
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
const sizes = [[390, 844], [430, 932], [744, 1133], [768, 1024], [820, 1180], [834, 1194], [1024, 1366]];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const engine = process.argv[2] ?? "chromium";
assert(["chromium", "webkit"].includes(engine));
const browser = await ({ chromium, webkit })[engine].launch();
const failures = [];

async function check([width, height], locale, reducedMotion) {
  const id = [width, height, locale, reducedMotion].join(" ");
  const ctx = await browser.newContext({
    viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion, serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  await ctx.route("**/*", async route => {
    const host = new URL(route.request().url()).origin;
    if (![origin, "http://127.0.0.1:54321", "http://localhost:54321"].includes(host)) {
      errors.push("Blocked external host " + host);
      return route.abort();
    }
    // Like MOBILE-FIX-BACK, keep WebKit on the HTTP-only loopback server.
    if (engine === "webkit" && route.request().resourceType() === "document") {
      const response = await route.fetch({ maxRedirects: 0 });
      const headers = response.headers();
      const csp = headers["content-security-policy"];
      if (csp) headers["content-security-policy"] = csp.replace(/upgrade-insecure-requests;?/g, "");
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await page.addInitScript(lang => localStorage.setItem("jojo-usafi.locale.v1", lang), locale);
  const home = origin + (locale === "sw" ? "/sw" : "");
  const shop = home + "/shop";
  page.setDefaultTimeout(6500);
  const at = async (target, offset) => {
    await target.evaluate((el, y) => window.scrollBy({ top: el.getBoundingClientRect().top - y, behavior: "instant" }), offset);
    await pause(550);
  };
  const turn = async side => {
    const size = side ? { width: height, height: width } : { width, height };
    await page.setViewportSize(size);
    // Under CPU load the original 650ms could elapse before the first paint.
    // Wait for the viewport and geometry, never for the *expected* item.
    await page.evaluate(async ({ width, height }) => {
      const start = performance.now();
      let previous = "", stable = 0;
      while (stable < 3) {
        await new Promise(requestAnimationFrame);
        // Shop can keep the outgoing grid for several stable frames during
        // the server's 12/24 change. Wait for the actual layout, never an SKU.
        const grid = document.querySelector("[data-shop-grid]:not([inert] *)");
        const pageSize = grid?.closest("[data-default]")?.dataset.default;
        // The filter sheet intentionally postpones that request until unlock.
        const changingPage = pageSize && document.documentElement.style.overflow !== "hidden" &&
          (pageSize !== (width >= 1024 ? "24" : "12") || getComputedStyle(grid).visibility === "hidden");
        const layout = JSON.stringify([scrollY, document.documentElement.scrollHeight,
          grid?.childElementCount, grid?.getBoundingClientRect().top,
          document.querySelector(".shop-sheet-trigger")?.getBoundingClientRect().top,
          document.querySelector(".need-stage")?.scrollLeft,
          document.querySelector(".showroom-shelf-rail")?.scrollLeft,
          document.querySelector(".need-slide[data-active] a")?.getAttribute("href")]);
        // A visual viewport can still be scaled after turning a phone.
        // Compare the CSS layout viewport used by the breakpoints.
        const root = document.documentElement;
        stable = !changingPage && root.clientWidth === width && root.clientHeight === height &&
          layout === previous ? stable + 1 : 0;
        previous = layout;
        if (performance.now() - start > 10000) throw new Error("Viewport did not settle: " + layout);
      }
    }, size);
  };
  const position = () => page.evaluate(() => scrollY);
  const visible = async (item, label) => {
    const rect = await item.boundingBox();
    const view = page.viewportSize();
    assert.ok(rect && rect.y + rect.height > 130 && rect.y < view.height - 70 &&
      rect.x < view.width - 30 && rect.x + rect.width > 30, label + " " + JSON.stringify(rect));
  };
  // Do not let the automation library scroll a sticky control into view.
  const touch = async locator => {
    const box = await locator.boundingBox();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  const button = page.locator(".shop-sheet-trigger");
  const sheet = page.locator("dialog[open].bottom-sheet");
  const brand = sheet.locator("label").filter({ hasText: "Multix" });
  const submit = sheet.locator("button").last();
  const tile = page.locator("[data-shop-grid]:not([inert] *) > [data-family]").nth(10);
  try {
    await page.goto(shop, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await pause(500);
    assert.equal(await page.locator("html").getAttribute("lang"), locale === "sw" ? "sw-TZ" : "en");
    if (width < 1024) {
    await button.tap();
    await brand.tap();
    assert.deepEqual(await sheet.locator("fieldset").evaluateAll(sets =>
      sets.map(el => el.querySelector("input").name || el.querySelector("input").type)),
    ["shop-category", "shop-sort", "checkbox"]);
    for (const side of [true, false]) {
      await turn(side);
      assert.ok(await brand.locator("input").isChecked(), "draft lost");
      assert.equal(await page.evaluate(() => document.documentElement.style.overflow), "hidden");
    }
    await page.keyboard.press("Escape");
    await sheet.waitFor({ state: "hidden" });
    await pause(150);
    assert.notEqual(await page.evaluate(() => document.documentElement.style.overflow), "hidden");

    } else {
      assert.ok(await page.locator(".shop-side [data-brand=multix]").isVisible());
    }
    await at(tile, height * 0.33);
    const product = await tile.locator("a[aria-label]").getAttribute("href");
    for (const side of [true, false]) {
      await turn(side);
      await visible(tile, "Shop item");
      assert.equal(await tile.locator("a[aria-label]").getAttribute("href"), product);
    }

    if (width < 1024) {
      const before = await position();
      await touch(button);
      await brand.tap();
      await submit.tap();
      await page.waitForURL(/brand=multix/);
      await pause(860);
      assert.equal(await position(), 0, "new filter should start at the top");
      const filtered = await page.evaluate(() => {
        scrollTo({ top: 320, behavior: "instant" });
        return scrollY;
      });
      await pause(200);
      await page.goBack();
      await page.waitForURL(shop);
      await pause(650);
      assert.ok(Math.abs(await position() - before) <= 2, "Back " + before + " → " + await position());
      await page.goForward();
      await page.waitForURL(/brand=multix/);
      await pause(650);
      assert.ok(Math.abs(await position() - filtered) <= 2, "Forward " + filtered + " → " + await position());
      await page.goBack();
      await page.waitForURL(shop);
      await pause(550);
    }

    const itemY = (await tile.boundingBox()).y;
    const retry = page.getByRole("button", { name: locale === "sw" ? "Jaribu Tena" : "Try Again", exact: true });
    await ctx.setOffline(true);
    if (width === 1024) {
      await page.locator(".shop-side [data-brand=multix]").tap();
    } else {
      await touch(page.locator('.shop-bar button[role="radio"]').nth(1));
    }
    await retry.waitFor();
    assert.equal(page.url(), shop);
    assert.equal(await tile.locator("a[aria-label]").getAttribute("href"), product);
    // The inline notice adds height. Verify the shopper still sees the same
    // product, including browsers that anchor the content automatically.
    if (width < 1024) {
      await visible(tile, "offline product");
      assert.ok(Math.abs((await tile.boundingBox()).y - itemY) <= 52, "offline jump");
    }
    await ctx.setOffline(false);
    await retry.tap();
    await page.waitForURL(width === 1024 ? /brand=multix/ : /category=|need=/);
    await retry.waitFor({ state: "hidden" });

    if (width === 768) {
      await page.goto(shop);
      await turn(true);
      // Keep a family beyond the narrow first page when 24 cards become 12.
      const id = await page.locator("[data-shop-grid] > [data-family]").nth(18).getAttribute("data-family");
      const deep = page.locator(`[data-shop-grid] > [data-family="${id}"]`);
      await at(deep, 212);
      await turn(false);
      await visible(deep, "item beyond first batch");
      assert.equal(new URL(page.url()).searchParams.get("page"), "2");

      await at(tile, height * 0.33);
      // Isolate the exact-pixel input check. WebKit can move the document
      // with the grid as the toolbar settles, even with no scripted scroll.
      // Leave native anchoring in place for every product and panel check.
      const anchoring = engine === "webkit" ? await page.evaluate(() => {
        const root = document.documentElement;
        const previous = root.style.overflowAnchor;
        root.style.overflowAnchor = "none";
        return previous;
      }) : null;
      await page.setViewportSize({ width: height, height: width });
      // Simulate new input inside the settling period. The delayed
      // correction must yield, even when the new target is a different row.
      await page.evaluate(() => {
        document.body.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaY: 150 }));
        scrollTo({ top: 550, behavior: "instant" });
      });
      await pause(500);
      assert.equal(await position(), 550);
      if (anchoring !== null) await page.evaluate(previous => {
        document.documentElement.style.overflowAnchor = previous;
      }, anchoring);
      await turn(false);
    }

    if (width === 744) {
      // Turn back as soon as the 24-card slice mounts, before waiting for
      // placement. The interim row at the old scroll offset belongs to page 2.
      await page.goto(shop);
      await turn(false);
      await at(tile, height * 0.33);
      const family = await tile.getAttribute("data-family");
      await page.setViewportSize({ width: height, height: width });
      await page.waitForFunction(() =>
        document.querySelector("[data-shop-grid]:not([inert] *)")?.childElementCount === 24);
      await turn(false);
      assert.equal(new URL(page.url()).searchParams.get("page"), null);
      assert.equal(await tile.getAttribute("data-family"), family);
      await visible(tile, "Shop item across a quick page-size change");
    }

    await page.goto(home + (locale === "sw" ? "" : "/"), { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    await pause(500);
    await at(page.locator("#shop-by-need"), 65);
    const kitchen = page.locator(".need-bars button").nth(1);
    await kitchen.tap();
    await pause(1100);
    const current = page.locator('.need-slide[data-active] a').first();
    const link = await current.getAttribute("href");
    assert.match(link, /kitchen/);
    for (const side of [true, false]) {
      await turn(side);
      assert.equal(await current.getAttribute("href"), link, "category changed");
      assert.equal(await kitchen.getAttribute("aria-current"), "true");
      await visible(current, "Kitchen");
    }
    const rail = page.locator(".showroom-shelf-rail");
    await at(rail, 145);
    await rail.evaluate(el => el.scrollTo({ left: el.children[2].offsetLeft - el.children[0].offsetLeft, behavior: "instant" }));
    await pause(350);
    for (const side of [true, false]) {
      await turn(side);
      await visible(rail.locator(":scope > li").nth(2), "Home item");
    }
    await at(page.locator("#how-ordering-works"), 105);
    for (const side of [true, false]) {
      await turn(side);
      await visible(page.locator("#how-ordering-works"), "ordering steps");
    }
    assert.deepEqual(errors, []);
    console.log("PASS", id);
  } catch (err) {
    failures.push(id);
    console.error("FAIL", id, err.stack?.split("\n").slice(0, 6).join("\n"), errors);
  } finally {
    await ctx.close();
  }
}

try {
  const cases = sizes.flatMap(size => ["en", "sw"].flatMap(lang =>
    ["no-preference", "reduce"].map(motion => [size, lang, motion])));
  for (let i = 0; i < cases.length; i += 4) {
    await Promise.all(cases.slice(i, i + 4).map(args => check(...args)));
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
