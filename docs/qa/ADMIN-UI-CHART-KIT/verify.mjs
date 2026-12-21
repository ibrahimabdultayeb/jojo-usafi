// Run from the project root. All pages use local files and fixed data.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { output, render } from "./build.mjs";

await render();
const browser = await chromium.launch();
const issues = [];
const value = async el => Number(await el.getAttribute("aria-valuenow"));
const focused = el => el.evaluate(n => n === document.activeElement);
const shot = (page, name) => page.screenshot({ path: resolve(output, name + ".png"), fullPage: true });

async function open(name, width, javaScriptEnabled = true) {
  const page = await browser.newPage({
    offline: true, javaScriptEnabled, hasTouch: true, viewport: { width, height: 1100 },
  });
  page.setDefaultTimeout(3500);
  page.on("pageerror", e => issues.push(e.message));
  page.on("console", m => {
    if (["error", "warning"].includes(m.type())) issues.push(m.text());
  });
  page.on("request", r => {
    if (!r.url().startsWith("file:")) issues.push("Unexpected external request");
  });
  await page.goto(pathToFileURL(resolve(output, name + ".html")).href);
  return page;
}

async function beforeHydration() {
  const page = await open("index", 390, false);
  const plot = await page.locator("div[role=slider]").first().boundingBox();
  const last = await page.locator("[data-series=current]").last().boundingBox();
  assert.ok(last.width > 0 && last.x + last.width <= plot.x + plot.width);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  console.log("Before hydration, last bar ends at", last.x + last.width, "of", plot.x + plot.width);
  await page.close();
}

async function interactions(page) {
  const button = name => page.getByRole("button", { name, exact: true });
  const charts = page.locator("div[role=slider]");
  const plot = charts.first();
  const start = page.locator("[data-trim=start]"), end = page.locator("[data-trim=end]");
  const grip = page.locator("[data-trim=move]");
  const bounds = () => Promise.all([value(start), value(end)]);
  const bar = plot.locator('[data-day="2026-12-18"][data-series=current]');
  const geometry = () => bar.evaluate(n => {
    const { x, width } = n.getBBox();
    return [x, width];
  });
  const wait = ms => page.waitForTimeout(ms);
  await wait(550);
  assert.deepEqual(await bounds(), [44, 50]);
  assert.equal(await value(plot), 6);
  assert.deepEqual(await page.getByRole("meter").evaluateAll(nodes =>
    nodes.map(n => [Number(n.ariaValueNow), Number(n.ariaValueMax)])),
    [[25, 100], [85, 100], [37.5, 100], [5, 7], [0, 7]]);
  await shot(page, "desktop");
  const from = await geometry();
  await button("30 days").click();
  await wait(110);
  const during = await geometry();
  await wait(500);
  const to = await geometry();
  console.log("18 Dec bar [position, width]", from, during, to);
  assert.ok(from[0] < during[0] && during[0] < to[0]);
  assert.ok(from[1] > during[1] && during[1] > to[1]);
  assert.deepEqual(await bounds(), [21, 50]);
  await button("7 days").click();
  await wait(500);
  await button("Gross profit").click();
  await wait(500);
  assert.equal(await plot.locator("[data-mark=unknown]").count(), 1);
  assert.equal(await page.locator("svg text").filter({ hasText: "\u00d7" }).count(), 1);
  await shot(page, "profit");
  await plot.press("Home");
  await plot.press("ArrowRight");
  assert.deepEqual(await charts.evaluateAll(nodes => nodes.map(n => Number(n.ariaValueNow))), [2, 2, 2, 2]);
  await plot.press("ArrowRight");
  assert.match(await plot.getAttribute("aria-valuetext"), /Cost missing/);
  await plot.press("End");
  assert.match(await plot.getAttribute("aria-valuetext"), /Today so far/);
  const toggle = page.getByRole("switch");
  const previous = plot.locator("[data-series=previous]");
  await toggle.click();
  await wait(80);
  assert.ok(await previous.count());
  await wait(480);
  assert.equal(await previous.count(), 0);
  for (const delay of [100, 100, 520]) {
    await toggle.click();
    await wait(delay);
  }
  assert.equal(await previous.count(), 7);
  await start.press("Shift+ArrowLeft");
  assert.deepEqual(await bounds(), [37, 50]);
  await grip.press("Home");
  assert.deepEqual(await bounds(), [1, 14]);
  await grip.press("End");
  assert.deepEqual(await bounds(), [37, 50]);
  await end.press("Home");
  await start.press("End");
  assert.deepEqual(await bounds(), [37, 37]);
  await button("Custom").click();
  assert.ok(await focused(start));
  await button("7 days").click();
  await wait(520);
  const width = handle => handle.evaluate(n => n.parentElement.parentElement.clientWidth);
  const track = await width(start);
  for (const [handle, days, expected] of [[start, 14, [30, 50]], [grip, 7, [23, 43]]]) {
    const box = await handle.boundingBox();
    const x = box.x + (handle === start ? 35 : 22), y = box.y + 22;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - days * track / 50, y, { steps: 8 });
    await page.mouse.up();
    assert.deepEqual(await bounds(), expected);
    await wait(510);
  }
  const rect = await plot.boundingBox();
  await page.touchscreen.tap(rect.x + rect.width * .02, rect.y + 80);
  assert.equal(await value(plot), 1);
  console.log("Passed meter values, keyboard, compare reversal, mouse drags and tap");

  // Exercise a narrow touch drag with Chromium's actual touch event pipeline.
  await page.setViewportSize({ width: 390, height: 1000 });
  await wait(500);
  const edge = await end.boundingBox();
  const touch = await page.context().newCDPSession(page);
  const step = (type, dx) => touch.send("Input.dispatchTouchEvent", {
    type, touchPoints: type === "touchEnd" ? [] : [{ x: edge.x + 8 - dx, y: edge.y + 22 }],
  });
  const distance = (await width(end)) * 7 / 50;
  await step("touchStart", 0);
  for (let i = 1; i <= 5; i++) await step("touchMove", distance * i / 5);
  await step("touchEnd");
  await touch.detach();
  assert.deepEqual(await bounds(), [23, 36]);
  console.log("Touch end handle", await bounds());

  await page.emulateMedia({ reducedMotion: "reduce" });
  await wait(320);
  await button("7 days").click();
  await wait(230);
  await plot.press("Home");
  await wait(200);
  await plot.press("ArrowRight");
  await wait(32);
  const old = plot.locator("[inert]");
  assert.equal(await old.getAttribute("aria-hidden"), "true");
  const opacity = await old.evaluate(n => Number(getComputedStyle(n).opacity));
  assert.ok(opacity > 0 && opacity < 1);
  const highlight = () => plot.locator("span:not([inert]) > svg > path").first().getAttribute("d");
  const path = await highlight();
  assert.ok(path && await focused(plot));
  assert.equal(await value(plot), 2);
  await wait(190);
  assert.equal(await old.count(), 0);
  assert.equal(await highlight(), path);
  assert.ok(await focused(plot));
  assert.equal(await page.locator(".kit-counter:not(.kit-counter--still)").count(), 0);
  console.log("Reduced motion, old layer opacity", opacity, "stable highlight and focus");
  await plot.press("End");
  await plot.press("ArrowLeft");
  await page.locator("summary").click();
  await wait(200);
  assert.equal(await page.locator("tbody tr").count(), 7);
  assert.equal(await page.locator("tbody tr[aria-current=date]").count(), 1);
}

async function layouts(page) {
  for (const lang of ["en", "sw"]) {
    if (lang === "sw") await page.getByRole("button", { name: "Kiswahili" }).click();
    await page.waitForTimeout(190);
    assert.equal(await page.locator("[aria-labelledby=kit-charts]").getAttribute("lang"), lang);
    for (const width of [390, 430, 768, 1024, 1440, 1920, 3440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(130);
      const layout = await page.evaluate(() => {
        const grips = [...document.querySelectorAll("[data-trim]")];
        const ruler = grips[0].parentElement.parentElement.previousElementSibling;
        const ticks = [...ruler.children].filter(n => n.clientWidth).map(n => n.getBoundingClientRect());
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          goodGrips: grips.filter(n => {
            const b = n.getBoundingClientRect();
            return b.width >= 44 && b.height >= 44 && b.left >= 0 && b.right <= innerWidth;
          }).length,
          readable: ticks.length >= 2 && ticks.every((b, i) => !i || b.left >= ticks[i - 1].right),
        };
      });
      assert.deepEqual(layout, { overflow: 0, goodGrips: 3, readable: true }, lang + " " + width);
      if ([390, 1024].includes(width)) await shot(page, lang + width);
    }
    console.log(lang, "passed 7 widths");
  }
}

async function edgeCases() {
  const page = await open("cases", 390);
  const loc = s => page.locator(s);
  const start = loc("[data-trim=start]");
  const events = async () => JSON.parse(await loc("output").textContent());
  await page.waitForTimeout(400);
  assert.equal(await loc("#partial [data-mark=unknown]").count(), 6);
  const current = loc("#partial [data-series=current]");
  assert.equal(await current.count(), 1);
  assert.match(await current.getAttribute("fill"), /^url\(/);
  assert.equal(await loc("#partial [data-series=previous]").count(), 0);
  assert.equal(await loc("#quiet [data-mark=zero]").count(), 7);
  assert.equal(await loc("#quiet [data-series]").count(), 0);
  assert.equal(await loc("#failed [role=slider]").count(), 0);
  for (const id of ["partial", "failed"]) assert.equal(await loc("#" + id + " a").getAttribute("href"), "/retry");
  assert.equal(await loc("#mini svg line").count(), 1);
  assert.equal(await loc('[aria-label="Daily orders"]').count(), 1);
  assert.equal(await loc('[aria-label="Daily revenue"]').count(), 0);
  await start.press("ArrowLeft");
  await start.press("ArrowLeft");
  assert.deepEqual(await events(), []);
  await page.waitForTimeout(430);
  assert.deepEqual(await events(), [{ start: "2026-12-06", end: "2026-12-14" }]);
  for (const cancel of [true, false]) {
    const box = await start.boundingBox();
    const x = box.x + 32, y = box.y + 22;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 64, y, { steps: 6 });
    assert.ok(await value(start) < 6);
    assert.equal((await events()).length, 1);
    if (cancel) await start.dispatchEvent("pointercancel", { pointerId: 1, bubbles: true });
    await page.mouse.up();
    if (cancel) {
      assert.equal(await value(start), 6);
      assert.equal((await events()).length, 1);
      await page.waitForTimeout(480);
    }
  }
  assert.equal((await events()).length, 2);
  await start.press("ArrowRight");
  await loc("#reset").evaluate(n => n.click());
  await page.waitForTimeout(400);
  assert.equal(await value(start), 8);
  await start.press("ArrowLeft");
  await loc("#lock").evaluate(n => n.click());
  await page.waitForTimeout(400);
  assert.ok(await start.isDisabled());
  assert.equal((await events()).length, 2);
  console.log("Passed failure, zero, gaps, orders-only, cancel and superseded edits", await events());
  await page.close();
}

try {
  console.log("Offline Chromium", browser.version());
  await beforeHydration();
  const page = await open("index", 1440);
  await interactions(page);
  await layouts(page);
  await page.close();
  await edgeCases();
  assert.deepEqual(issues, []);
  console.log("Passed with no browser errors, warnings or external requests.");
} finally {
  await browser.close();
}
