// Local-only. Each page has a fresh, in-memory Chromium profile.
import assert from "node:assert/strict";
import { chromium } from "playwright";

const url = "http://127.0.0.1:3402/dev/family-card";
const browser = await chromium.launch();
const viewport = { width: 320, height: 700 };
const errors = [];
const add = "button[aria-busy]:not([inert], [inert] *)";
try {
  for (const lang of ["en", "sw"]) {
    const sw = lang === "sw";
    const page = await browser.newPage({ viewport, reducedMotion: sw ? "reduce" : "no-preference" });
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(url + "?lang=" + lang);
    const grid = page.locator('[data-grid="regular"]');
    const card = grid.locator("article").first();
    const controls = card.locator("[aria-pressed]");
    await controls.first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const height = () => card.evaluate(c => c.offsetHeight);
    const before = await height();
    const opening = await card.getAttribute("data-sku");
    const firstUrl = await card.locator("a").first().getAttribute("href");
    await controls.last().focus();
    await page.keyboard.press("Space");
    const changed = await card.getAttribute("data-sku");
    assert.notEqual(changed, opening);
    assert.notEqual(await card.locator("a").first().getAttribute("href"), firstUrl);
    assert.equal(await controls.last().evaluate(el => document.activeElement === el), true);
    const transition = await card.locator("[data-size]").evaluate(el => {
      const style = getComputedStyle(el.parentElement);
      return [style.animationName,style.animationDuration];
    });
    assert.match(transition[0], sw ? /fade/ : /swap/);
    assert.equal(transition[1], sw ? "0.15s" : "0.2s");
    await page.keyboard.press("Tab");
    assert.ok(await card.locator(add).evaluate(el => document.activeElement === el));
    await page.keyboard.press("Enter");
    await card.locator('[data-open="true"]').waitFor();
    assert.match(await card.locator('[role="status"]').textContent(), sw ? /idadi 1 kikapuni/ : /1 in cart/);
    assert.equal(await card.locator("[data-note]").innerText(), "");
    assert.equal(await card.locator("[data-open=true] div button").evaluate(el=>el === document.activeElement), true);
    assert.equal(await height(), before);
    assert.equal(await page.locator('.shop-float,[role="dialog"]').count(), 0);
    await controls.first().press("Enter");
    assert.equal(await card.locator("[data-open=false]").count(), 1);
    await controls.last().press("Space");
    assert.equal(await card.locator("[data-open=true]").count(), 1);
    assert.equal(await card.locator("[data-motion]").count(), 0);
    await controls.first().press("Space");
    await card.locator(add).click();
    await card.locator('[data-open="true"]').waitFor();
    const compact = page.locator('[data-grid="compact"] article').first();
    assert.equal(await compact.locator("[data-open=true]").count(), 1);
    await compact.locator(add).click();
    await page.waitForFunction(sku => JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")).find(l => l.sku === sku)?.quantity === 2, opening);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("jojo-usafi.cart.v1"))),
      [{sku:changed,quantity:1},{sku:opening,quantity:2}]);
    assert.equal(await height(), before);

    const reduce = compact.locator("[data-open=true] div button").first();
    await reduce.press("Space");
    assert.match(await reduce.getAttribute("aria-label"),sw ? /^Ondoa/ : /^Remove/);
    await reduce.press("Space");
    assert.ok(await compact.locator(add).evaluate(el => el === document.activeElement));
    const frames = await compact.evaluate(async el => {
      const pill = el.querySelector("[data-open]");
      await Promise.all(pill.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
      const samples = [];
      const record = () => samples.push([pill.getBoundingClientRect().width,el.offsetHeight,el.querySelector("strong").offsetTop]);
      record();
      pill.querySelector("button[aria-busy]").focus({preventScroll:true});
      pill.querySelector("button[aria-busy]").click();
      for (let i=0;i<12 && pill.dataset.open !== "true";i++) await new Promise(resolve => requestAnimationFrame(resolve));
      const transition = pill.getAnimations().find(a=>a.transitionProperty==="width");
      if (transition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        transition.pause();
        for (const ms of [60,150,240]) { transition.currentTime = ms; record(); }
        transition.finish();
      }
      await new Promise(resolve=>requestAnimationFrame(resolve));
      record();
      return samples;
    });
    console.log(lang, "stepper widths",frames.map(([w])=>w));
    assert.equal(frames[0][0],44);
    assert.ok(frames.at(-1)[0] > 100);
    assert.ok(frames.every(([,h,y])=>h === frames[0][1] && y === frames[0][2]));
    if (!sw) assert.ok(frames.some(([w])=>w>44 && w<frames.at(-1)[0]));
    assert.ok(await reduce.evaluate(el=>el===document.activeElement));
    if (sw) assert.equal(frames.length,2);
    assert.match(await compact.locator("[role=status]").textContent(),sw ? /idadi 1 kikapuni/ : /1 in cart/);
    const out = grid.locator("article:has(button [data-out])").first();
    await out.locator("button:has([data-out])").first().press("Space");
    assert.equal(await out.locator('[aria-pressed="true"] [data-out]').count(),1);
    assert.equal(await out.locator("[data-note]").innerText(), sw ? "Imeisha" : "Sold Out");
    assert.ok(await out.locator(add).isDisabled());
    const low = grid.locator('article:has([data-note="low"])').first();
    const sku = await low.getAttribute("data-sku");
    const limit = Number((await low.locator("[data-note]").innerText()).match(/\d+/)[0]);
    const fixed = grid.locator(`[data-sku="${sku}"]`);
    for (let n = 1; n <= limit; n++) await fixed.locator(add).click();
    assert.ok(await fixed.locator(add).isDisabled());
    assert.equal(await fixed.locator("[data-note]").innerText(), sw ? "Zimebaki " + limit + " tu" : "Only " + limit + " left");
    assert.equal(await fixed.locator("[data-open=true] div button").evaluate(el => el === document.activeElement), true);
    assert.equal(await fixed.locator("[data-open] div > span > [aria-hidden=true]").last().innerText(), String(limit));
    assert.equal(await page.locator("[data-fixture] article img").count(), 0);
    assert.equal(await page.locator("[data-fixture] " + add + ":disabled").count(), 3);
    assert.equal(await page.locator("[data-fixture] [data-out]").count(), 6);
    const examples = page.locator("[data-reuse]");
    const standalone = examples.locator(add);
    const baseCount = await examples.locator("[data-open=true]").count() ? 1 : 0;
    const baseline = await examples.boundingBox();
    await standalone.first().click();
    await standalone.nth(1).click();
    await standalone.last().click();
    assert.equal(await examples.locator("[data-adds]").getAttribute("data-adds"),"1");
    assert.deepEqual(await examples.locator("[data-open=true] span [aria-hidden]").allTextContents(),
      Array(3).fill(String(3+baseCount)));
    assert.equal((await examples.boundingBox()).height,baseline.height);
    assert.equal(await page.locator(".shop-float").count(),0);
    await page.close();

    const plain = await browser.newPage({ viewport, javaScriptEnabled:false });
    await plain.goto(url + "?lang=" + lang);
    const destinations = await plain.locator('[data-grid="regular"] article a').evaluateAll(links => [...new Set(links.map(a => a.pathname))]);
    assert.equal(destinations.length, 95);
    assert.ok(destinations.every(path => path.startsWith(sw ? "/sw/product/" : "/product/")));
    await plain.close();
    console.log(lang, "keyboard, motion, live status, cart limits, sold-out, fallback and 95 no-JS destinations passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
