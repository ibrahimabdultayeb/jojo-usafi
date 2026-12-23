// Local, signed-out regression for the two storefront entry points.
// Run after loading Use-LocalSupabase.ps1 and starting the production build on 3405.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:" + (process.env.JOJO_QA_PORT ?? "3405");
const database = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, database, "Load local Supabase first");

async function check(browser, locale) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: "block",
  });
  try {
    await page.route("**/*", async route => {
      const request = route.request();
      if (![origin, database].includes(new URL(request.url()).origin)) return route.abort();
      if (browser.browserType() === webkit && request.resourceType() === "document") {
        // Local HTTP has no TLS listener. Keep the other CSP directives intact.
        const response = await route.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        const csp = headers["content-security-policy"];
        if (csp) headers["content-security-policy"] = csp.replace(/upgrade-insecure-requests;?/g, "");
        return route.fulfill({ response, headers });
      }
      return route.continue();
    });
    await page.addInitScript(() => {
      const css = new CSSStyleSheet();
      css.replaceSync("html { scrollbar-gutter: auto !important; overflow-y: scroll }");
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, css];
    });
    const response = await page.goto(origin + (locale === "sw" ? "/sw" : "/"));
    assert.equal(response.status(), 200);
    const card = page.locator('[aria-labelledby="language-chooser-title"]');
    await card.waitFor();
    await page.evaluate(() => document.fonts.ready);

    const position = () => page.evaluate(() => [scrollX, scrollY, document.body.clientWidth]);
    async function challenge(modal) {
      const start = await position();
      await page.mouse.move(4, 4);
      await page.mouse.wheel(0, 500);
      await page.keyboard.press("PageDown");
      await page.keyboard.press("End");
      await page.mouse.move(388, 290);
      await page.mouse.down();
      await page.mouse.move(388, 350, { steps: 3 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      assert.deepEqual(await position(), start, "Page moved while locked");
      assert.ok(await modal.isVisible(), "Drag dismissed the modal");
      await page.keyboard.press("Escape");
      await modal.waitFor({ state: "hidden" });
      await page.waitForFunction(() => getComputedStyle(document.documentElement).overflowY === "scroll");
      assert.deepEqual(await position(), start, "Page jumped on close");
    }

    const error = await card.evaluate(node => {
      const box = node.getBoundingClientRect();
      const view = window.visualViewport;
      return Math.max(
        Math.abs(box.x + box.width / 2 - view.offsetLeft - view.width / 2),
        Math.abs(box.y + box.height / 2 - view.offsetTop - view.height / 2),
      );
    });
    assert.ok(error <= 1, `Chooser is off centre by ${error}px`);
    await challenge(card);

    await page.mouse.move(140, 345);
    await page.mouse.wheel(0, 600);
    await page.waitForFunction(() => scrollY > 0);
    await page.waitForTimeout(500);
    const before = await position();
    // Activate without asking Playwright to scroll the trigger into view.
    await page.locator('[data-qa-anchor="menu"]:visible').first().evaluate(button => button.click());
    const menu = page.locator("dialog.slide-over[open]");
    await menu.waitFor();
    assert.deepEqual(await position(), before, "Page jumped on open");
    await challenge(menu);
    await page.mouse.move(100, 220);
    await page.mouse.wheel(0, -500);
    await page.waitForFunction(previous => scrollY < previous, before[1]);
    console.log(browser.browserType().name(), locale, "passed");
  } finally {
    await page.close();
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  try {
    for (const locale of ["en", "sw"]) await check(browser, locale);
  } finally {
    await browser.close();
  }
}
