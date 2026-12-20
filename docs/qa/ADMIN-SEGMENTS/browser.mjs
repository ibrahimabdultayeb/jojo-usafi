// node docs/qa/ADMIN-SEGMENTS/browser.mjs <local Playwright owner storage state> [port]
// Local production build only. Keep the disposable session outside Git.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const [, , storageState, port = "3016"] = process.argv;
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
assert(storageState && /^\d+$/.test(port));
const baseURL = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
  args: ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      storageState, baseURL, viewport: { width, height: width === 390 ? 844 : 900 },
      hasTouch: width === 390, isMobile: width === 390,
    });
    await page.route("**/quick-action", route => route.abort());
    await page.goto("/admin/orders?lang=en&stage=new,preparing");
    const group = page.getByRole("radiogroup", { name: "Order status" });
    const selected = group.getByRole("radio", { checked: true });
    await group.locator(".rubber-segment__thumb[style*='inset']").waitFor();
    assert.match(await selected.innerText(), /New order.*Preparing/s);
    assert.equal(await group.locator('[tabindex="0"]').count(), 1);
    await selected.press("Home");
    await page.waitForURL(url => !url.searchParams.has("stage"));
    assert.match(await selected.innerText(), /^All\s*\d+/);
    await selected.press("End");
    await page.waitForURL(/stage=delivery_failed/);
    assert(await selected.evaluate(el => el.matches(":focus-visible") &&
      getComputedStyle(el).outlineStyle !== "none"));
    if (width === 390) {
      await page.waitForFunction(() => document.querySelector('[data-left] > .rubber-segment'));
    }
    await selected.press("ArrowLeft");
    await page.waitForURL(/stage=cancelled/);
    await selected.press("ArrowRight");
    await page.waitForURL(/stage=delivery_failed/);
    await page.reload();
    assert.match(await selected.innerText(), /Delivery failed/);

    await page.goto("/admin?lang=en");
    const ranges = page.locator("main .rubber-segment").first();
    await ranges.locator(".rubber-segment__thumb[style*='inset']").waitFor();
    await ranges.evaluate(el => {
      const observer = new MutationObserver(() => {
        if (el.getAttribute("aria-disabled") === "true" && el.parentElement.ariaBusy === "true") {
          el.dataset.sawPending = "yes";
          observer.disconnect();
        }
      });
      observer.observe(el, { attributes: true });
    });
    await ranges.getByRole("radio", { name: "30 days" }).click();
    await page.waitForURL(/range=30d/);
    assert.equal(await ranges.getAttribute("data-saw-pending"), "yes");
    await ranges.getByRole("radio", { name: "Custom" }).click();
    await page.locator("input[name=from]").waitFor();
    await page.keyboard.press("Escape");
    await page.locator("input[name=from]").waitFor({ state: "hidden" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await ranges.locator(".rubber-segment__thumb[style*='inset']").waitFor();
    assert.match(await ranges.getByRole("radio", { checked: true }).innerText(), /30 days/);
    // Check the painted pill, not a hydration-time data attribute.
    const metric = page.locator("main .rubber-segment").nth(1);
    await metric.locator(".rubber-segment__thumb[style*='inset']").waitFor();
    const clips = await metric.evaluate(async el => {
      const thumb = el.querySelector(".rubber-segment__thumb");
      const before = thumb.style.clipPath;
      el.querySelectorAll("button")[2].click();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const early = thumb.style.clipPath;
      await new Promise(resolve => setTimeout(resolve, 700));
      return [before, early, thumb.style.clipPath];
    });
    assert.notEqual(clips[0], clips[1]);
    assert.equal(clips[1], clips[2]);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
