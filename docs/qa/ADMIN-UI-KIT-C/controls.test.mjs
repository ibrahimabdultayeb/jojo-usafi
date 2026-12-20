// Run separately from the browser-free Vitest suite with node --test.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { build } from "vite";

let browser, output;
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
  output = Array.isArray(buildResult) ? buildResult[0].output : buildResult.output;
  browser = await chromium.launch();
});
async function mount(t, width = 390, hasTouch = true, locale = "") {
  const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch });
  t.after(() => page.close());
  page.setDefaultTimeout(3000);
  await page.setContent(`<!doctype html><body class="admin-root"><div class="admin-workspace" id="root" data-locale="${locale}"></div>`);
  await page.addStyleTag({ content: output.find(item => item.fileName.endsWith(".css")).source });
  await page.addScriptTag({ content: output.find(item => item.type === "chunk").code });
  return page;
}
after(async () => browser?.close());

test("JellyRadio selects with Space, skips disabled choices and wraps with the arrows", async t => {
  const page = await mount(t);
  const radios = page.getByRole("radio");
  const first = radios.first(), last = radios.last();
  await first.focus();
  assert.equal(await radios.nth(1).isDisabled(), true);
  assert.equal(await page.getByRole("radiogroup", { name: "Njia ya Malipo" }).getAttribute("aria-invalid"), "true");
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

test("SpringCheck exposes a native mixed state and Space submits or clears the value", async t => {
  const page = await mount(t);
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

test("ScrubField supports drafts, range feedback, clamping, step buttons and Shift arrows", async t => {
  const page = await mount(t);
  const number = page.getByRole("spinbutton");
  const minus = page.getByRole("button", { name: "Decrease" });
  const plus = page.getByRole("button", { name: "Increase" });
  for (const button of [minus, plus]) {
    const box = await button.boundingBox();
    assert.ok(box.width >= 48 && box.height >= 48);
  }
  await number.fill("99");
  assert.equal(await number.inputValue(), "99");
  assert.equal(await number.getAttribute("aria-invalid"), "true");
  assert.ok(await page.getByRole("alert").filter({ hasText: "multiples" }).isVisible());
  await number.press("Enter");
  assert.equal(await number.inputValue(), "50");
  assert.ok(await plus.isDisabled());
  await number.fill("-1");
  await number.blur();
  assert.ok(await minus.isDisabled());
  assert.equal(await number.inputValue(), "2");
  await number.fill("3");
  await number.press("ArrowUp");
  assert.equal(await number.inputValue(), "4");
  await number.fill("24");
  await number.press("Enter");
  await plus.click();
  assert.equal(await number.inputValue(), "26");
  await minus.click();
  assert.equal(await number.inputValue(), "24");
  for (const [key, value] of [["ArrowUp", "26"], ["Shift+ArrowUp", "46"],
    ["ArrowDown", "44"], ["Shift+ArrowDown", "24"]]) {
    await number.press(key);
    assert.equal(await number.inputValue(), value);
  }
  await number.fill("18");
  await number.press("Escape");
  assert.equal(await number.inputValue(), "24");
  assert.equal(await number.evaluate(el => document.getElementById(el.getAttribute("aria-describedby")).textContent), "pcs");
  assert.equal(await number.evaluate(el => new FormData(el.form).get("count")), "24");
});

test("ScrubField handles mouse drag, cancellation and touch without pointer capture", async t => {
  const desktop = await mount(t, 1024, false);
  const grip = desktop.locator("span:has(+ input[type=number])");
  const number = desktop.getByRole("spinbutton");
  const { x, y, width, height } = await grip.boundingBox();
  assert.ok(width >= 44 && height >= 44);
  const pointer = { pointerId: 42, pointerType: "touch", clientX: x, button: 0 };
  await grip.dispatchEvent("pointerdown", pointer);
  await grip.dispatchEvent("pointermove", { ...pointer, clientX: x + 40 });
  assert.equal(await number.inputValue(), "4");
  await desktop.mouse.move(x + 10, y + 10);
  await desktop.mouse.down();
  await desktop.mouse.move(x + 42, y + 10);
  assert.equal(await number.inputValue(), "12");
  await desktop.keyboard.press("Escape");
  await desktop.mouse.up();
  assert.equal(await number.inputValue(), "4");
});

test("a phone swipe over the number scrolls the page and preserves the quantity", async t => {
  const page = await mount(t);
  const number = page.getByRole("spinbutton");
  const initial = await number.inputValue();
  const { x, y } = await number.boundingBox();
  const client = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) => client.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", [{ x: x + 5, y: y + 20 }]);
  await touch("touchMove", [{ x: x + 24, y: y - 70 }]);
  await touch("touchMove", [{ x: x + 42, y: y - 120 }]);
  await touch("touchEnd", []);
  await page.waitForFunction(() => scrollY > 0);
  assert.equal(await number.inputValue(), initial);
});

test("PageHeader keeps actions and toolbar within the available space", async t => {
  const page = await mount(t);
  const header = page.locator("header").first();
  const title = header.getByRole("heading", { level: 1 });
  const save = header.getByRole("button", { name: "Hifadhi Mabadiliko" });
  assert.equal(await page.locator("header").last().innerText(), "Hesabu");
  for (const width of [390, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    const box = await header.boundingBox();
    const action = await save.boundingBox();
    const heading = await title.boundingBox();
    const toolbar = await header.getByRole("searchbox").boundingBox();
    assert.ok(action.height >= 48);
    assert.ok(action.x + action.width <= box.x + box.width + 1);
    assert.ok(width === 390 ? action.y > heading.y + heading.height : action.x >= heading.x + heading.width);
    assert.ok(toolbar.y >= action.y + action.height);
    assert.ok(await header.evaluate(el => el.scrollWidth <= el.clientWidth));
  }
});

test("reduced motion keeps the brief state fade without jelly or spring transforms", async t => {
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const page = await mount(t, 1024, false);
    await page.emulateMedia({ reducedMotion });
    const result = await page.evaluate(async () => {
      const radio = document.querySelector("input[type=radio]:not(:checked):not(:disabled)");
      const check = document.querySelector("input[type=checkbox]");
      const read = el => {
        el.focus();
        el.click();
        const face = el.nextElementSibling;
        return face.getAnimations({ subtree: true }).map(animation => ({
          name: animation.animationName || animation.transitionProperty,
          transform: animation.effect.getKeyframes().some(frame => "transform" in frame),
          duration: animation.effect.getTiming().duration,
        }));
      };
      const radioEffects = read(radio);
      const checkEffects = read(check);
      return [radioEffects, checkEffects];
    });
    for (const effects of result) {
      if (reducedMotion === "reduce") {
        assert.ok(effects.every(effect => !effect.transform), JSON.stringify(effects));
        assert.ok(effects.some(effect => effect.name === "opacity" && effect.duration === 120), JSON.stringify(effects));
      } else {
        assert.ok(effects.some(effect => effect.transform && effect.duration === 300), JSON.stringify(effects));
      }
    }
  }
});

for (const locale of ["en", "sw"]) {
  test("FormsShowcase fits every viewport and resets examples in " + locale, async t => {
    const page = await mount(t, 390, false, locale);
    const reset = page.getByRole("button", { name: locale === "en" ? "Reset Examples" : "Rejesha Mifano" });
    await reset.waitFor();
    for (const width of [390, 430, 768, 1024, 1366, 1440, 1920, 2560, 3440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => {
        const elements = document.querySelectorAll("body, header, section, [role=radiogroup]");
        return [...elements].every(el => el.scrollWidth <= el.clientWidth);
      }), "Control overflow at " + width);
    }
    const pack = page.getByRole("spinbutton").nth(1);
    await pack.press("ArrowUp");
    assert.equal(await pack.inputValue(), "4");
    assert.equal(await page.getByRole("alert").count(), 1);
    const checks = page.getByRole("checkbox");
    await checks.first().uncheck();
    assert.equal(await page.getByRole("alert").count(), 0);
    await checks.nth(1).check();
    assert.ok(await page.getByRole("spinbutton").first().isDisabled());
    // Global disabled styles must not paint the native input over the label.
    const hidden = page.locator("input[type=radio]:disabled, input[type=checkbox]:disabled");
    assert.ok(await hidden.count() > 0);
    assert.ok(await hidden.evaluateAll(inputs => inputs.every(el =>
      getComputedStyle(el).opacity === "0" && Number(getComputedStyle(el.nextElementSibling).opacity) > 0
    )));
    await reset.click();
    assert.equal(await page.getByRole("alert").count(), 2);
    assert.ok(await page.getByRole("spinbutton").first().isEnabled());
  });
}
