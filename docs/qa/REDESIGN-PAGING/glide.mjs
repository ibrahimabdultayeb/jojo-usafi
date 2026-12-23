// node docs/qa/REDESIGN-PAGING/glide.mjs — isolated Chromium, no server or database.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build } from "vite";

const bundle = await build({
  configFile: false, logLevel: "error", oxc: { jsx: { runtime: "automatic" } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  resolve: { alias: { "@": resolve("src"), "next/navigation": "virtual:navigation" } },
  plugins: [{
    name: "paging-sample",
    resolveId(id) { if (id === "virtual:navigation") return id; },
    load(id) {
      if (id === "virtual:navigation") return `
        const go = url => window.navigate(url);
        const router = { push: go, replace: go, refresh: go };
        export const usePathname = () => location.pathname, useRouter = () => router;
        export const useSearchParams = () => new URLSearchParams(location.search);`;
    },
  }],
  build: { write: false, lib: {
    entry: fileURLToPath(new URL("glide.jsx", import.meta.url)), formats: ["iife"], name: "PagingSample",
  } },
});
const { output } = Array.isArray(bundle) ? bundle[0] : bundle;
const css = output.find(a => a.fileName.endsWith(".css")).source.replaceAll(
  /\/showroom\/(manrope|archivo)\.woff2/g, (_, name) =>
    "data:font/woff2;base64," + readFileSync("public/showroom/" + name + ".woff2").toString("base64"),
);
const js = output.find(a => a.type === "chunk").code.replaceAll("</script", "<\\/script");
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Shop paging · isolated sample</title><style>${css}</style><div id="root"></div><script>${js}</script>`;

const browser = await chromium.launch();
const errors = [];
async function check(width, height, lang, reduced = false, above = false) {
  const touch = width < 1024;
  const siteReduced = reduced && width === 768;
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: touch, reducedMotion: reduced && !siteReduced ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", route => {
    if (route.request().resourceType() === "document") return route.fulfill({ contentType: "text/html", body: html });
    errors.push(route.request().url());
    return route.abort();
  });
  if (siteReduced) await page.addInitScript(() => localStorage.setItem("jojo-usafi.reduce-motion", "true"));
  await page.goto("http://localhost/shop?lang=" + lang);
  const chip = page.getByRole("combobox", { name: lang === "sw" ? /Bidhaa Kwa Ukurasa/ : /Products Per Page/ });
  await chip.waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (above) await page.locator("section").evaluate(el => { el.style.marginTop = innerHeight - 295 + "px"; });
  const initial = await chip.boundingBox();
  assert.equal(initial.height, 44);
  assert.equal(await page.locator("select").count(), 0);
  const menu = page.locator("body > .glide-select__menu");
  const options = page.getByRole("option");
  // Sample actual frames, including the interval before the menu unmounts.
  await page.evaluate(() => {
    window.samples = [];
    window.swaps = [];
    document.addEventListener("animationstart", event => {
      if (event.animationName === "gs-swap") window.swaps.push(event.target.innerText);
    });
    const sample = () => {
      const popup = document.querySelector(".glide-select__menu");
      if (popup) {
        const style = getComputedStyle(popup);
        const pill = popup.querySelector(".glide-select__pill");
        window.samples.push({
          state: popup.dataset.state, duration: style.animationDuration, opacity: Number(style.opacity),
          scale: new DOMMatrix(style.transform).a, y: new DOMMatrix(getComputedStyle(pill).transform).f,
        });
      }
      requestAnimationFrame(sample);
    };
    sample();
  });
  if (touch) await chip.tap();
  else await chip.press("Enter");
  await menu.waitFor();
  await page.waitForTimeout(500);
  assert.equal(await menu.getAttribute("data-side"), above ? "top" : "bottom");
  assert.deepEqual(await options.evaluateAll(rows => rows.map(r => r.offsetHeight)), [44, 44, 44]);
  assert.deepEqual(await options.allInnerTexts(), [12, 24, 48].map(n => n + (lang === "sw" ? " kwa ukurasa" : " per page")));
  assert.equal(await menu.locator('[aria-selected=true] .glide-select__check:visible').count(), 1);
  assert.equal(await menu.locator('.glide-select__check:visible').count(), 1);
  const bounds = await menu.evaluate(el => {
    const rect = sel => document.querySelector(sel).getBoundingClientRect();
    const { top, bottom, left, right } = el.getBoundingClientRect();
    const dock = rect('[data-qa=mobile-dock]');
    const ceiling = Math.max(rect("header").bottom, innerWidth < 1024 ? rect(".shop-bar").bottom : 0);
    return { top: top - ceiling, bottom: (dock.height ? dock.top : innerHeight) - bottom,
      left, right: innerWidth - right, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  assert(Math.min(bounds.top, bounds.bottom, bounds.left, bounds.right) >= 7.5 && bounds.overflow <= 0, JSON.stringify(bounds));
  const scroll = await page.evaluate(() => scrollY);
  await page.mouse.move(5, height / 2);
  await page.mouse.wheel(0, 198);
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => scrollY), scroll);
  await chip.press("End");
  await page.waitForTimeout(270);
  if (height === 374) {
    await page.locator(".shop-bar").evaluate(el => { el.style.height = "92px"; });
    await page.waitForFunction(() => document.querySelector('[role="listbox"]').clientHeight <= 60);
    await page.waitForTimeout(60);
  }
  const last = options.last();
  assert.equal(await chip.getAttribute("aria-activedescendant"), await last.getAttribute("id"));
  assert(await last.evaluate(el => {
    const r = el.getBoundingClientRect();
    const list = el.closest('[role="listbox"]').getBoundingClientRect();
    return r.top >= list.top - 1 && r.bottom <= list.bottom + 1 &&
      [r.left + 8, r.right - 8].every(x => el.contains(document.elementFromPoint(x, r.top + 22)));
  }), "Last option must be fully visible and hit-testable");
  if (!reduced) {
    assert.match(await menu.locator(".glide-select__pill").evaluate(el => getComputedStyle(el).transitionDuration), /^0.22s/);
  }
  const beforePick = await chip.boundingBox();
  assert.equal(beforePick.height, initial.height);
  if (touch) await last.tap();
  else await chip.press("Enter");
  const loading = page.locator("[data-digits][data-pending] .lattice-loader");
  await loading.first().waitFor();
  assert.equal(await loading.count(), 2);
  assert(await loading.evaluateAll(loaders => loaders.every(loader => {
    const r = loader.closest("[data-digits]").getBoundingClientRect();
    const l = loader.getBoundingClientRect();
    return Math.abs(l.x + l.width / 2 - r.x - r.width / 2) < 0.5 && Math.abs(l.y + l.height / 2 - r.y - r.height / 2) < 0.5;
  })), "Progress must stay centred in the original count");
  assert.deepEqual(await chip.boundingBox(), beforePick);
  await menu.waitFor({ state: "detached" });
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.documentElement).overflow), "hidden");
  await page.waitForFunction(() => document.querySelector("[role=combobox]").ariaLabel.includes("48"));
  assert.equal(await page.locator("select").count(), 0);
  assert.equal(await loading.count(), 0);
  if (!reduced) await page.waitForFunction(() => window.swaps.length > 0);
  assert.deepEqual(await page.evaluate(() => window.swaps),
    reduced ? [] : [await chip.locator(".glide-select__label").innerText()]);
  const frames = await page.evaluate(() => window.samples);
  if (reduced) assert(frames.every(f => f.scale === 1 && f.state === "open"));
  else {
    for (const [state, duration] of [["open", "0.18s"], ["closing", "0.12s"]]) {
      assert(frames.some(f => f.state === state && f.duration === duration && f.opacity > 0 && f.opacity < 1 &&
        f.scale > .95 && f.scale < 1), "Missing intermediate " + state + " frame");
    }
    const start = width >= 1024 ? 45 : 0;
    assert(frames.some(f => f.y > start && f.y < 90), "Missing intermediate highlight frame");
  }
  await chip.press("ArrowDown");
  await page.getByRole("listbox").waitFor();
  await chip.press("Escape");
  await menu.waitFor({ state: "detached" });
  assert(await chip.evaluate(el => el === document.activeElement));
  if (reduced) {
    // Return from the bottom pager without hiding the selector behind the sticky bars.
    await page.locator("section > nav a[rel=next]").click();
    await page.waitForFunction(() => document.querySelector('[data-shop-grid] [data-family]').dataset.family === "49");
    assert(await chip.evaluate(el => {
      const r = el.getBoundingClientRect();
      return [r.top + 1, r.bottom - 1].every(y => el.contains(document.elementFromPoint(r.x + r.width / 2, y)));
    }), "The whole button must be reachable after paging");
  }
  await page.close();
  console.log("OK", width, height, lang, reduced ? "reduced" : "full", above ? "up" : "down");
}

try {
  for (const [width, height] of [[320,568],[390,844],[430,932],[768,1024],[1024,768],[1440,900],[1920,1080],[3440,1440]]) {
    await Promise.all(["en", "sw"].map(lang => check(width, height, lang)));
  }
  await Promise.all([check(390,374,"sw"), check(820,334,"en"), check(1440,600,"sw",false,true)]);
  await Promise.all([check(390,844,"en",true), check(768,1024,"sw",true), check(1440,900,"en",true)]);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
