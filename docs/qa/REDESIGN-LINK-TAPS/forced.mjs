// Run on the unmodified production app. Suppress React and the native action
// independently. Never call preventDefault in the forced-failure cases.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { base, kinds, open, panel, prepare, selectors, start } from "./links.mjs";

function simulate({ native, early }) {
  const trace = { early, root: false, handler: false, bubbles: 0 };
  window.addEventListener("click", e => {
    const a = e.target.closest("a");
    trace.root = !!window.jojoLinkRecovery;
    const key = Object.keys(a).find(k => k.startsWith("__reactProps"));
    trace.handler = typeof a[key]?.onClick === "function";
    // React reads the current props during delegated dispatch on document.
    if (key) a[key] = { ...a[key], onClick: undefined };
  }, { capture: true, once: true });
  window.addEventListener("click", e => {
    const a = e.target.closest("a");
    const href = a.getAttribute("href");
    trace.bubbles++;
    trace.trusted = e.isTrusted;
    trace.button = e.button;
    trace.prevented = e.defaultPrevented;
    sessionStorage.trace = JSON.stringify(trace);
    // The recovery listener has already seen the real anchor. Remove its
    // activation behaviour only for the browser's final default action.
    if (!native) {
      a.removeAttribute("href");
      setTimeout(() => {
        trace.prevented = e.defaultPrevented;
        sessionStorage.trace = JSON.stringify(trace);
        a.setAttribute("href", href);
      }, 0);
    }
  }, { once: true });
}

async function verifyStorage(page) {
  const [cart, draft] = await page.evaluate(() => [
    JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")),
    JSON.parse(sessionStorage.getItem("jojo-usafi.checkout-draft.v1")),
  ]);
  assert.deepEqual(cart, [{ sku: "EP01-A02", quantity: 1 }]);
  assert.equal(draft.details.fullName, "Link Test");
  assert.equal(draft.details.instructions, "Test draft");
}

async function run(browser, kind, locale, mode) {
  const { page, documents } = await open(browser, locale, locale === "en" ? 390 : 820);
  const early = mode === "early", native = mode === "slow", disabled = mode === "disabled";
  let release, requests = 0;
  const gate = new Promise(resolve => { release = resolve; });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message.slice(0, 160)));
  const label = [browser.browserType().name(), locale, kind, mode].join(" ");
  try {
    if (disabled) await page.addInitScript(() => { window.jojoLinkRecovery = true; });
    const from = start(kind, locale);
    let a, to;
    if (early) {
      await page.route(base + "/_next/static/**/*.js", async route => {
        await gate;
        await route.fallback().catch(() => {});
      });
      await page.goto(from, { waitUntil: "commit" });
      a = page.locator(selectors[kind]).filter({ visible: true }).first();
      await a.waitFor();
      to = new URL(await a.getAttribute("href"), from);
    } else {
      ({ a, to } = await prepare(page, kind, locale, 600));
    }

    // Complete intent prefetch before the slow native control so an
    // unrelated in-flight fetch cannot be torn down with the source page.
    if (native) {
      await a.focus();
      await page.waitForTimeout(500);
      await page.waitForLoadState("networkidle");
    }
    const count = documents();
    const depth = await page.evaluate(() => history.length);
    await page.evaluate(simulate, { native, early });
    await page.route(url => url.href === to.href, async route => {
      if (route.request().isNavigationRequest()) {
        requests++;
        release();
        if (native) await new Promise(resolve => setTimeout(resolve, 1800));
      }
      return route.fallback();
    });
    const begin = Date.now();
    await a.tap();
    if (disabled) {
      await page.waitForTimeout(1200);
      assert.equal(page.url(), from);
      assert.equal(requests, 0);
      assert.equal(documents(), count);
    } else {
      await page.waitForURL(to.href, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(800);
      assert.equal(page.url(), to.href);
      assert.equal(requests, 1, "destination requests");
      assert.equal(documents() - count, 1, "document loads");
      assert.equal(await page.evaluate(() => history.length), depth + Number(!panel(kind)), "history depth");
      if (native) assert.ok(Date.now() - begin >= 1800);
      await verifyStorage(page);
    }
    const observed = await page.evaluate(() => JSON.parse(sessionStorage.trace));
    assert.deepEqual(observed, { early, root: true, handler: !early, bubbles: 1, trusted: true, button: 0, prevented: false });
    if (!disabled) {
      await page.goBack({ waitUntil: "commit" });
      await page.waitForURL(from, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector(".cart-count-feedback"));
      await page.waitForTimeout(650);
      assert.equal(page.url(), from);
      assert.ok(await page.evaluate(() => !history.state?.jojoPanel &&
        !document.querySelector('dialog[open],[aria-modal="true"]') &&
        document.documentElement.style.overflowY !== "hidden" && document.body.style.overflowY !== "hidden"), "panel/lock on Back");
      await verifyStorage(page);
    }
    assert.deepEqual(errors, []);
    console.log("PASS", label, requests);
  } catch (e) {
    console.error("FAIL", label, page.url().replace(base, ""), "docs", documents(), "requests", requests,
      e.message.slice(0, 420), e.stack.split("\n").find(s => s.includes("forced.mjs:")), errors);
    process.exitCode = 1;
  } finally {
    release();
    await page.context().close();
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const kind of kinds) {
      await Promise.all(["disabled", "en", "sw"].map(s =>
        run(browser, kind, s === "sw" ? "sw" : "en", s === "disabled" ? s : "recovery")));
    }
    await Promise.all([run(browser, "tile", "en", "early"), run(browser, "checkout", "sw", "slow")]);
  } finally { await browser.close(); }
}
