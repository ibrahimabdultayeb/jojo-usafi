// Run against a loopback dev or production server after Use-LocalSupabase.ps1.
// Check the actual attribute too. Production React can leave it stale silently.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3402";
const database = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, database);
const browser = await chromium.launch({ args: ["--disable-extensions"] });
try {
  for (const [lang, width] of [["en", 390], ["sw", 1440]]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
      storageState: { cookies: [], origins: [{
        origin, localStorage: [{ name: "jojo-usafi.locale.v1", value: lang }],
      }] },
    });
    // Let React start while the locale provider's chunk is still in flight.
    let delayed = false;
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === origin && url.pathname === "/api/events") return route.fulfill({ status: 204 });
      if (![origin, database].includes(url.origin) || request.method() !== "GET") return route.abort();
      if (request.resourceType() === "script" && /\/layout[.-]/.test(url.pathname)) {
        delayed = true;
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
      return route.continue();
    });
    const page = await context.newPage();
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => {
      if (/hydrat|Minified React error/i.test(message.text())) problems.push(message.text());
    });
    const response = await page.goto(origin + (lang === "en" ? "/shop" : "/sw/shop"));
    assert.equal(response.status(), 200);
    const group = page.locator(".shop-filter-tabs .rubber-segment");
    assert.ok(delayed, "Expected a storefront layout chunk");
    await group.waitFor({ state: "attached" });
    await page.waitForFunction(() => document.documentElement.hasAttribute("data-showroom-reduced"));
    assert.deepEqual(problems, []);
    await page.waitForFunction(() =>
      document.querySelector(".shop-filter-tabs .rubber-segment")?.dataset.reduced === "true", null, { timeout: 5000 });
    // IDs can look internally consistent even when the server and React disagree.
    // Compare with the mounted props in this browser-only check (React 19).
    const ids = await page.locator(".showroom-footer-group h2 > button").evaluateAll(buttons =>
      buttons.map(button => {
        const key = Object.keys(button).find(name => name.startsWith("__reactProps"));
        const dom = button.getAttribute("aria-controls");
        return [dom, button[key]?.["aria-controls"], !!document.getElementById(dom)];
      }));
    assert.ok(ids.length > 0 && ids.every(([dom, react, linked]) => linked && dom === react), JSON.stringify(ids));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => !document.documentElement.hasAttribute("data-showroom-reduced"));
    assert.equal(await group.getAttribute("data-reduced"), null);
    assert.deepEqual(problems, []);
    console.log(`${lang} ${width}px Shop hydration and motion change passed`);
    await context.close();
  }
} finally {
  await browser.close();
}
