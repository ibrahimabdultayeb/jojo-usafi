// node --test docs/qa/MOBILE-FIX-BACK/shop.test.mjs with the local build on 3405.
import assert from "node:assert/strict";
import { test } from "node:test";
import { chromium } from "playwright";

const site = "http://127.0.0.1:" + (process.env.JOJO_QA_PORT ?? "3405");
const local = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, local);

async function shop(t, width, height, lang = "en") {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: "block",
  });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => [site, local].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  await page.addInitScript(lang => localStorage.setItem("jojo-usafi.locale.v1", lang), lang);
  const url = site + (lang === "sw" ? "/sw" : "") + "/shop";
  await page.goto(url);
  await page.waitForFunction(() => history.state?.shopEntry);
  await page.evaluate(() => document.fonts.ready);
  const trigger = page.locator(".shop-sheet-trigger");
  const sheet = page.locator("dialog[open].bottom-sheet");
  const brand = sheet.locator("label").filter({ hasText: "Multix" });
  const position = () => page.evaluate(() => scrollY);
  const dismiss = async () => {
    await page.goBack({ waitUntil: "commit" });
    await sheet.waitFor({ state: "hidden" });
    await page.waitForFunction(() => !history.state?.jojoPanel && document.documentElement.style.overflow !== "hidden");
    await page.waitForTimeout(550);
  };
  return { page, url, trigger, sheet, brand, position, dismiss };
}

for (const [width, height, index] of [[390, 844, 10], [768, 1024, 10], [820, 1180, 10]]) {
  test("rotate an open sheet then Back at " + width, async t => {
    const { page, trigger, sheet, brand, dismiss } = await shop(t, width, height);
    const tile = page.locator("[data-shop-grid]:not([inert] *) > [data-family]").nth(index);
    await tile.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
    await page.waitForTimeout(450);
    const product = await tile.locator("a[aria-label]").getAttribute("href");
    // Open without scrolling the page to the desktop toolbar.
    await trigger.evaluate(el => el.click());
    await brand.tap();
    await sheet.locator('[name="shop-sort"]').nth(1).check();
    await page.setViewportSize({ width: height, height: width });
    await page.waitForTimeout(600);
    assert.ok(await brand.locator("input").isChecked());
    assert.ok(await sheet.locator('[name="shop-sort"]').nth(1).isChecked());
    assert.equal(await page.evaluate(() => history.state?.jojoPanel?.panel), "filter");
    const list = page.url();
    assert.equal(new URL(list).searchParams.has("brand"), false);
    await dismiss();
    assert.equal(page.url(), list);
    assert.equal(new URL(list).searchParams.has("brand"), false);
    assert.equal(await tile.locator("a[aria-label]").getAttribute("href"), product);
    const rect = await tile.boundingBox();
    assert.ok(rect.y + rect.height > 120 && rect.y < width - 70, JSON.stringify(rect));
    await page.goForward({ waitUntil: "commit" });
    await sheet.waitFor();
    assert.ok(await brand.locator("input").isChecked());
    const depth = await page.evaluate(() => history.length);
    await page.reload();
    await sheet.waitFor();
    assert.equal(await page.evaluate(() => history.length), depth);
    await dismiss();
    assert.equal(page.url(), list);
  });
}

for (const [width, height, lang] of [[390, 844, "en"], [1024, 768, "sw"], [1440, 900, "en"], [1920, 1080, "sw"]]) {
  test("apply, Back and Forward online and after Try Again at " + width, async t => {
    const { page, url, trigger, sheet, brand, position } = await shop(t, width, height, lang);
    const side = page.locator(".shop-side [data-brand=multix]");
    if (width >= 1024) assert.match(await side.innerText(), /Multix/);
    for (const offline of [false, true]) {
      await page.evaluate(y => scrollTo({ top: y, behavior: "instant" }), width < 1024 ? 1450 : 100);
      await page.waitForTimeout(350);
      const original = await position();
      assert.ok(original > 0);
      const first = page.locator("[data-family] a[aria-label]").first();
      const product = await first.getAttribute("href");
      const tap = async button => {
        const box = await button.boundingBox();
        await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      };
      if (width < 1024) { await tap(trigger); await brand.tap(); }
      if (offline) await page.context().setOffline(true);
      if (width >= 1024) await side.tap();
      else await sheet.locator("button").last().tap();
      if (offline) {
        const retry = page.getByRole("button", { name: lang === "sw" ? "Jaribu Tena" : "Try Again", exact: true });
        await retry.waitFor();
        assert.equal(page.url(), url);
        assert.equal(await first.getAttribute("href"), product);
        await page.context().setOffline(false);
        await tap(retry);
      }
      const filtered = url + "?brand=multix";
      await page.waitForURL(filtered);
      await page.waitForTimeout(850);
      await page.evaluate(() => scrollTo({ top: 320, behavior: "instant" }));
      await page.waitForTimeout(250);
      const target = await position();
      assert.ok(target > 0);
      const traverse = async (direction, expected, y) => {
        await page[direction]({ waitUntil: "commit" });
        await page.waitForURL(expected);
        await page.waitForTimeout(800);
        assert.equal(await sheet.isVisible(), false);
        assert.equal(await page.locator('.shop-sheet-trigger span:visible,.shop-side [data-brand=multix][aria-current]:visible').count() > 0, expected === filtered);
        const actual = await position();
        assert.ok(Math.abs(actual - y) <= 2, `${direction}, offline=${offline}, expected ${y}, got ${actual}`);
      };
      await traverse("goBack", url, original);
      assert.equal(await first.getAttribute("href"), product);
      await traverse("goForward", filtered, target);
      await traverse("goBack", url, original);
    }
  });
}
