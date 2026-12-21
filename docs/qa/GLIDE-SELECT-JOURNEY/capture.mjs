// Local authenticated Owner only. Run after a build using the same verified
// worktree-private stack as GLIDE-SELECT-ADOPT. Never read hosted credentials.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { chromium } from "playwright";
import { withChoices } from "./choices.mjs";
import { env } from "../ADMIN-LISTS-2-PRODUCTS/local.mjs";
import { openPage, menu } from "../GLIDE-SELECT-ADOPT/local.mjs";

const phase = process.argv[2];
assert(["before", "after", "motion"].includes(phase));
const base = "http://127.0.0.1:3387";
assert.equal(env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:62321");
const before = phase === "before";
const motion = phase === "motion";
const file = name => new URL(name, import.meta.url);
const save = (name, data) => writeFileSync(file(name + ".json"), JSON.stringify(data, null, 2) + "\n");
const previous = before ? {} : JSON.parse(readFileSync(file("before.json")));
const results = {};
const frames = [];
const journey = "/admin/more/analytics/website-journey";
const sections = { filters: "section:has(> form[action*='website-journey'])", share: "#share", split: "#funnel" };
const slot = name => '.glide-select:has(select[name="' + name + '"])';
const trigger = name => slot(name) + " button";
const names = ["category", "zone", "source", "device", "campaign", "share-place", "share-page", "split-by"];

async function inspect(page) {
  const info = await page.locator(".glide-select:has(select)").evaluateAll(nodes => nodes.map(node => {
    const button = node.querySelector("button");
    const mirror = node.querySelector("select");
    const { x, y, width, height } = node.getBoundingClientRect();
    const native = getComputedStyle(mirror);
    const chip = getComputedStyle(button);
    return {
      name: mirror.name, box: [x + scrollX, y + scrollY, width, height],
      label: button.getAttribute("aria-label"), text: button.querySelector(".glide-select__label").textContent,
      chip: [chip.opacity, chip.height, chip.position], mirror: [native.opacity, native.position, native.clipPath],
      options: mirror.options.length, size: node.dataset.size
    };
  }));
  assert.deepEqual(info.map(row => row.name), names);
  for (const row of info) {
    assert.equal(row.box[3], 44);
    assert(row.label && row.text);
    assert.equal(row.chip[0], before ? "0" : "1");
    assert.deepEqual(row.mirror, before ? ["1", "static", "none"] : ["0", "absolute", "inset(50%)"]);
    if (!before) {
      assert.equal(row.size, "lg");
      assert.equal(row.chip[1], "44px");
    }
  }
  return info;
}

async function centre(page, section) {
  await page.locator(sections[section]).evaluate(el => el.scrollIntoView({block: "center", behavior: "instant"}));
  await page.mouse.move(1, 1);
  await wait(420);
}

async function shot(page, section, id) {
  const viewport = page.viewportSize();
  const rect = await page.locator(sections[section]).boundingBox();
  const popup = await page.locator(menu).boundingBox({timeout: 120}).catch(() => null);
  const x = Math.max(0, Math.floor(Math.min(rect.x, popup?.x ?? Infinity)) - 12);
  const y = Math.max(0, Math.floor(Math.min(rect.y, popup?.y ?? Infinity)) - 12);
  const right = Math.max(rect.x + rect.width, popup ? popup.x + popup.width : 0);
  const bottom = Math.max(rect.y + rect.height, popup ? popup.y + popup.height : 0);
  const width = Math.min(viewport.width, Math.ceil(right) + 12) - x;
  const height = Math.min(viewport.height, Math.ceil(bottom) + 12) - y;
  assert(rect.y >= 0 && rect.y + rect.height <= viewport.height, JSON.stringify(rect));
  if (id.endsWith("open")) assert(popup && popup.y >= 0 && popup.y + popup.height <= viewport.height);
  writeFileSync(file((motion ? "after" : phase) + "/" + id + ".png"), await page.screenshot({clip: {x, y, width, height}}));
}

async function activate(page, locator) {
  if (page.viewportSize().width === 390) await locator.tap();
  else await locator.click();
}
async function pictures(page, key) {
  for (const [section, name] of [["filters", "source"], ["share", "share-page"], ["split", "split-by"]]) {
    const button = page.locator(trigger(name));
    await centre(page, section);
    await shot(page, section, key + "-" + section + "-closed");
    await activate(page, button);
    await page.locator(menu).waitFor();
    await wait(480);
    await shot(page, section, key + "-" + section + "-open");
    await page.keyboard.press("Escape");
    await page.locator(".glide-select__menu").waitFor({state: "detached"});
    await button.evaluate(el => el.blur());
  }
}

// Track layout slots, not the chip's intentional press scale or menu animation.
// Query on each frame because Split by navigates and replaces elements.
async function startTrace(page, name) {
  const selectors = Object.fromEntries(names.map(n => [n, slot(n)]));
  if (name === "share-category" || name === "share-product") selectors[name] = slot(name);
  Object.assign(selectors, {
    apply: sections.filters + " button[type=submit]", reset: sections.filters + " a",
    shareHeading: "#share h2", destination: "#share [data-options]", language: "#share .rubber-segment",
    link: "#share code", copy: "#share .admin-button", funnel: "#funnel h2", splitTitle: "#split h3"
  });
  await page.evaluate(selectors => {
    const boxes = () => Object.entries(selectors).map(([key, selector]) => {
      const el = document.querySelector(selector);
      if (!el || !el.getClientRects().length) throw Error("Missing anchor " + key);
      const { x, y, width, height } = el.getBoundingClientRect();
      // The heading text changes with the dimension.
      return [key, key === "splitTitle" ? [x, y, height] : [x, y, width, height]];
    });
    const baseline = boxes();
    const trace = { count: 0, open: 0, busy: 0, maxPx: 0, anchors: baseline.map(([k]) => k) };
    let handle;
    const sample = () => {
      try {
        trace.count++;
        if (document.querySelector(".glide-select__menu[data-state=open]")) trace.open++;
        if (document.querySelector("#split [aria-busy=true] .glide-select")) trace.busy++;
        boxes().forEach(([key, coords], i) => {
          const original = baseline[i][1];
          const delta = Math.max(...coords.map((v, j) => Math.abs(v - original[j])));
          if (delta > trace.maxPx) {
            trace.maxPx = delta;
            trace.worst = { key, original, coords, frame: trace.count };
          }
        });
        handle = requestAnimationFrame(sample);
      } catch (error) {
        trace.error = String(error);
      }
    };
    handle = requestAnimationFrame(sample);
    window.finishTrace = () => { cancelAnimationFrame(handle); return trace; };
  }, selectors);
}

async function choose(page, key, name, index, keyboard = false) {
  const button = page.locator(trigger(name));
  const native = page.locator('select[name="' + name + '"]');
  const previous = await native.inputValue();
  const split = name === "split-by";
  const title = page.locator("#split h3");
  const heading = split && await title.textContent();
  assert(await button.evaluate(el => {
    const box = el.getBoundingClientRect();
    const label = el.closest("label");
    return getComputedStyle(el).opacity === "1" && box.height === 44 && box.width === el.parentElement.getBoundingClientRect().width
      && label.getBoundingClientRect().top < box.top && label.innerText.includes(el.getAttribute("aria-label"));
  }), key + " " + name);
  await startTrace(page, name);
  if (keyboard) {
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    assert(await button.evaluate(el => document.activeElement === el && parseFloat(getComputedStyle(el).outlineWidth) >= 2));
    await page.keyboard.press("Enter");
  } else await activate(page, button);
  const option = page.locator(menu + " [role=option]").nth(index);
  await option.waitFor();
  await wait(250);
  const text = await option.locator(".glide-select__name").textContent();
  if (name === "share-product" || name === "share-category") await shot(page, "share", key + "-" + name + "-open");
  if (keyboard) {
    await page.keyboard.press("Home");
    for (let i = 0; i < index; i++) await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
  } else await activate(page, option);
  if (split) {
    const busy = page.locator("#split label[aria-busy=true] .glide-select");
    await busy.waitFor();
    assert.equal(await busy.evaluate(el => getComputedStyle(el).opacity), "0.65");
    await page.waitForURL(url => url.searchParams.get("split") === "device");
    await page.locator("#split label[aria-busy=false]").waitFor();
    assert.notEqual(await title.textContent(), heading);
  }
  await page.locator(".glide-select__menu").waitFor({state: "detached"});
  await wait(350);
  const trace = await page.evaluate(() => window.finishTrace());
  const value = await native.inputValue();
  assert.notEqual(previous, value, name);
  assert.equal(await button.locator(".glide-select__label").textContent(), text);
  assert(await native.evaluate(el => el.tabIndex === -1 && getComputedStyle(el).opacity === "0"
    && (!el.form || new FormData(el.form).get(el.name) === el.value)));
  if (name === "share-category" || name === "share-product") {
    assert((await page.locator("#share code").textContent()).includes(value));
    await shot(page, "share", key + "-" + name + "-closed");
  }
  assert(!trace.error && trace.open > 0 && trace.count > trace.open && (!split || trace.busy > 0), JSON.stringify(trace));
  assert.equal(trace.maxPx, 0, key + " " + name + " " + JSON.stringify(trace.worst));
  frames.push({ key, name, keyboard, value, ...trace });
  console.log(key, name, trace.count, "frames", trace.maxPx, "px");
}

async function exercise(page, key, main) {
  await centre(page, "filters");
  await choose(page, key, "source", 1, true);
  if (!main) return;
  for (const name of ["category", "zone", "device", "campaign"]) await choose(page, key, name, 1);
  await centre(page, "share");
  await choose(page, key, "share-place", 1);
  await choose(page, key, "share-page", 1);
  await choose(page, key, "share-category", 1);
  await choose(page, key, "share-page", 2);
  await choose(page, key, "share-product", 1);
  await choose(page, key, "share-page", 0);
  await centre(page, "split");
  let requests = 0;
  // Hold only this local navigation so the pending state is observable.
  await page.route(url => url.pathname === journey && url.searchParams.get("split") === "device", async route => {
    requests++;
    await wait(450);
    await route.continue();
  });
  await choose(page, key, "split-by", 1);
  assert.equal(requests, 1, "Split navigation should make a single request");
}

async function check(browser, width, lang) {
  const key = lang + "-" + width;
  const main = [390, 1440].includes(width);
  const page = await openPage(browser, "owner", width, !main);
  try {
    // The helper sets host cookies on 127.0.0.1. Use a dedicated local port.
    await page.route("**/*", route => [base, env.NEXT_PUBLIC_SUPABASE_URL].includes(new URL(route.request().url()).origin)
      ? route.continue() : route.abort());
    await page.context().addCookies([{ name: "jojo_admin_lang", value: lang, url: base }]);
    await page.goto(base + journey + "?range=today&lang=" + lang, {waitUntil: "load", timeout: 30000});
    assert.equal(new URL(page.url()).pathname, journey);
    await page.locator(trigger("split-by")).waitFor();
    assert.equal(await page.locator("#split").evaluate(el => el.closest("[lang]").lang), lang);
    await page.evaluate(() => document.fonts.ready);
    await wait(750);
    const controls = await inspect(page);
    results[key] = controls;
    console.log(key, controls.map(c => c.name + "=" + c.box.slice(2).join("x")).join(", "));
    if (!before) assert.deepEqual(controls.map(c => c.box), previous[key].map(c => c.box), key);
    if (motion) {
      await exercise(page, key, main);
      save("frames", frames);
    } else {
      if (main && (!before || key === "en-1440")) await pictures(page, key);
      save(phase, results);
    }
  } finally {
    await page.context().close();
  }
}

mkdirSync(file((motion ? "after" : phase) + "/"), {recursive: true});
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3387"],
  { env, stdio: ["ignore", "pipe", "inherit"] });
try {
  await new Promise((resolve, reject) => {
    server.once("exit", code => reject(Error("Local server exited " + code)));
    server.stdout.on("data", chunk => { if (chunk.toString().includes("Ready in")) resolve(); });
    setTimeout(() => reject(Error("Local server start timed out")), 20000).unref();
  });
  const browser = await chromium.launch();
  try {
    const matrix = async () => {
      for (const width of [1440, 390, 430, 768, 1024, 1920, 3440]) {
        for (const lang of ["en", "sw"]) await check(browser, width, lang);
      }
    };
    if (motion) await withChoices(matrix);
    else await matrix();
  } finally {
    await browser.close();
  }
  console.log("PASS", phase, Object.keys(results).length, "views", frames.length, "sequences");
} finally {
  server.kill();
}
