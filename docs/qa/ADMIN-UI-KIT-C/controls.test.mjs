// Run separately from the browser-free Vitest suite with node --test.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

let browser, page;
before(async () => {
  const buildResult = await build({
    configFile: false, publicDir: false, logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    resolve: { alias: { "@": resolve("src") } },
    oxc: { jsx: { runtime: "automatic" } },
    build: {
      write: false,
      lib: { entry: resolve("docs/qa/ADMIN-UI-KIT-C/fixture.tsx"), formats: ["iife"], name: "Controls" },
    },
  });
  const { output } = Array.isArray(buildResult) ? buildResult[0] : buildResult;
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  page.setDefaultTimeout(3000);
  await page.setContent('<!doctype html><body class="admin-root"><div class="admin-workspace" id="root"></div>');
  await page.addStyleTag({ content: output.find(item => item.fileName.endsWith(".css")).source });
  await page.addScriptTag({ content: output.find(item => item.type === "chunk").code });
});
after(async () => browser?.close());

test("JellyRadio selects with Space, skips disabled choices and wraps with the arrows", async () => {
  const radios = page.getByRole("radio");
  const first = radios.first(), last = radios.last();
  await first.focus();
  assert.equal(await radios.nth(1).isDisabled(), true);
  assert.equal(await first.getAttribute("aria-invalid"), "true");
  await page.keyboard.press("Space");
  assert.equal(await first.isChecked(), true);
  assert.equal(await page.getByRole("alert").count(), 0);
  for (const [key, target] of [["ArrowRight", last], ["ArrowDown", first], ["ArrowLeft", last], ["ArrowUp", first]]) {
    await page.keyboard.press(key);
    assert.equal(await target.evaluate(el => el === document.activeElement && el.checked), true);
    assert.equal(await target.evaluate(el => new FormData(el.form).get("method")), await target.inputValue());
  }
  assert.ok((await first.boundingBox()).height >= 48);
  assert.ok(await page.evaluate(() => document.body.scrollWidth <= document.body.clientWidth));
  assert.ok(await last.evaluate(el => el.getBoundingClientRect().right <= document.body.clientWidth));
});

test("SpringCheck exposes a native mixed state and Space submits or clears the value", async () => {
  const all = page.getByRole("checkbox", { name: "Select All", exact: true });
  assert.equal(await all.evaluate(el => el.indeterminate), true);
  assert.equal(await all.evaluate(el => document.getElementById(el.getAttribute("aria-describedby")).textContent), "Include all items");
  await all.focus();
  for (const expected of [true, false]) {
    await page.keyboard.press("Space");
    assert.equal(await all.isChecked(), expected);
    assert.equal(await all.evaluate(el => el.indeterminate), false);
    assert.equal(await all.evaluate(el => new FormData(el.form).has("all")), expected);
  }
  assert.ok((await all.boundingBox()).height >= 48);
  assert.ok(await page.getByRole("checkbox", { name: "Locked" }).isDisabled());
});
