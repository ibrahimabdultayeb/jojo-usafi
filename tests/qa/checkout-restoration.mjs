// Local production build with scripts/dev/Use-LocalSupabase.ps1. No orders.
// node tests/qa/checkout-restoration.mjs <new-output.jsonl>
import assert from "node:assert/strict";
import { appendFileSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3406";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const csp = (await fetch(origin, { redirect: "manual" })).headers.get("content-security-policy");
assert(csp?.includes("127.0.0.1:54321") && !/supabase\.(co|in)/.test(csp));
const out = process.argv[2];
writeFileSync(out, "", { flag: "wx" });
const sizes = { 320: 568, 390: 844, 820: 1180, 1440: 900 };
const skus = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");

function observe(target) {
  let frames = [], previous;
  const visible = selector => document.querySelector(selector)?.getClientRects().length > 0;
  const sample = () => {
    if (location.pathname !== target || !visible("main")) return;
    const top = Math.round(document.querySelector("main").getBoundingClientRect().top + scrollY);
    const view = visible('[data-qa-anchor="checkout-confirmation"]') ? "receipt"
      : visible('[data-qa-anchor="checkout-recovery"]') ? "recovery"
      : visible("main [data-shelf=failed] button") ? "retry"
      : visible("main .purchase-start, main a.storefront-action[href$='/shop']") ? "empty"
      : visible("main [role=alert]") ? "alert"
      : visible("#checkout-form") ? "form" : visible(".cart-line") ? "lines"
      : visible("main .section-loader") ? "loading" : null;
    const alert = visible("main [role=alert]");
    const steps = visible(".checkout-progress");
    const state = [view, top, alert, steps].join("/");
    if (view && previous !== state) {
      frames.push({ view, top, alert, steps, ms: Math.round(performance.now()) });
      previous = state;
    }
  };
  function frame() { sample(); requestAnimationFrame(frame); }
  requestAnimationFrame(frame);
  window.takeFrames = () => {
    sample();
    const recorded = frames;
    frames = [];
    previous = null;
    return recorded;
  };
}

// Tab-only fixtures. Recovery is offline, with non-GET requests blocked as a second guard.
function setup({ scenario, cart, lang }) {
  if (scenario === "corrupt") {
    localStorage.setItem("jojo-usafi.cart.v1", "{");
    sessionStorage.setItem("jojo-usafi.checkout-draft.v1", "{");
  }
  if (scenario === "badAttempt") sessionStorage.setItem("jojo.checkout-attempt.v1", "{");
  if (scenario === "blocked" || scenario === "session") {
    const get = () => { throw new DOMException("Storage blocked", "SecurityError"); };
    Object.defineProperty(window, "sessionStorage", { get });
    if (scenario === "blocked") Object.defineProperty(window, "localStorage", { get });
  }
  if (scenario === "receipt") {
    sessionStorage.setItem("jojo-usafi.receipt.v1", JSON.stringify({
      name: "QA fixture", phone: "0700000000",
      order: { orderNumber: "QA-FIXTURE", totalTzs: 0, subtotalTzs: 0, deliveryFeeTzs: 0,
        zoneName: "QA", address: "QA", paymentPreference: "", items: [] },
    }));
  }
  if (scenario === "recovery") {
    Object.defineProperty(navigator, "onLine", { get: () => false });
    const key = "4dab86ac-2300-4a70-aa63-a02c3e27a210";
    const intent = { cart, fullName: "QA fixture", phone: "0700000000", email: "", zoneSlug: "",
      address: "", landmark: "", instructions: "", note: "", paymentPreference: "", locale: lang };
    sessionStorage.setItem("jojo.checkout-attempt.v1", JSON.stringify({
      version: 1, key, intent, original: intent, status: "unresolved",
    }));
    sessionStorage.setItem("jojo.checkout-submitted.v1", JSON.stringify({ key, totalTzs: 0 }));
  }
}

const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
async function run({ engine, width, lang, page, lines, slow, scenario }) {
  const target = (lang === "sw" ? "/sw/" : "/") + page;
  const cart = skus.slice(0, lines).map(sku => ({ sku, quantity: 1 }));
  const context = await browsers[engine].newContext({
    viewport: { width, height: sizes[width] }, isMobile: width < 1024, hasTouch: width < 1024,
    deviceScaleFactor: width < 1024 ? 2 : 1, serviceWorkers: "block",
    storageState: { cookies: [], origins: [{ origin, localStorage: [
      { name: "jojo-usafi.cart.v1", value: JSON.stringify(cart) },
      { name: "jojo-usafi.locale.v1", value: lang },
    ] }] },
  });
  const errors = [];
  let scripts = 0, fail = scenario === "retry";
  try {
    await context.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      if (![origin, db].includes(url.origin)) return route.abort();
      if (url.pathname === "/api/events") return route.fulfill({ status: 204 });
      if (["receipt", "recovery"].includes(scenario) && req.method() !== "GET") return route.abort();
      if (url.pathname === "/api/shelf" && url.searchParams.get("mode") === "packs") {
        if (fail) return route.fulfill({ status: 503, body: "Unavailable" });
        if (["receipt", "recovery"].includes(scenario)) return route.abort();
      }
      if (slow && req.resourceType() === "script") { scripts++; await wait(700); }
      if (engine === "webkit" && req.resourceType() === "document") {
        const response = await route.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        headers["content-security-policy"] = headers["content-security-policy"]?.replace(/;?\s*upgrade-insecure-requests/, "") ?? "";
        return route.fulfill({ response, headers });
      }
      return route.continue();
    });
    if (scenario) await context.addInitScript(setup, { scenario, cart, lang });
    await context.addInitScript(observe, target);
    const tab = await context.newPage();
    tab.setDefaultTimeout(20000);
    tab.on("pageerror", error => errors.push(error.message.slice(0, 100)));
    tab.on("console", msg => { if (/hydrat|Minified React error/i.test(msg.text())) errors.push(msg.text().slice(0, 100)); });
    const ready = async () => {
      const selector = lines ? page === "cart" ? ".cart-line" : ".purchase-items > li"
        : "main .purchase-start, main a.storefront-action[href$='/shop']";
      await tab.waitForFunction(([selector, count, target]) =>
        location.pathname === target && document.querySelectorAll(selector).length === count &&
        !document.querySelector("main .section-loader,.workspace-loader-overlay"), [selector, lines || 1, target]);
      await tab.waitForTimeout(240);
      return tab.evaluate(() => window.takeFrames());
    };
    await tab.goto(origin + target + (scenario === "receipt" ? "#received" : ""));
    if (scenario === "receipt" || scenario === "recovery") {
      const anchor = scenario === "receipt" ? "checkout-confirmation" : "checkout-recovery";
      await tab.locator('[data-qa-anchor="' + anchor + '"]').waitFor();
      await tab.waitForTimeout(200);
      return { cold: await tab.evaluate(() => window.takeFrames()), errors };
    }
    if (scenario === "retry") {
      const retry = tab.locator("main [data-shelf=failed] button").first();
      await retry.waitFor();
      fail = false;
      await retry.tap();
    }
    if (scenario === "session" || scenario === "badAttempt" || (scenario === "blocked" && page === "checkout")) {
      await tab.locator("main [role=alert]").first().waitFor();
      await tab.waitForFunction(() => !document.querySelector("main .section-loader"));
      return { cold: await tab.evaluate(() => window.takeFrames()), errors };
    }
    const cold = await ready();
    if (scenario) return { cold, errors };
    await tab.reload();
    const refresh = await ready();
    const go = !lines ? "main .purchase-start, main a.storefront-action[href$='/shop']"
      : page === "cart" ? 'a[href$="/checkout"]'
      : '.checkout-header a[href$="/cart"], main .storefront-breadcrumbs a[href$="/cart"]';
    await tab.locator(go).filter({ visible: true }).first().click();
    await tab.waitForFunction(target => location.pathname !== target &&
      !document.querySelector(".workspace-loader-route,.workspace-loader-overlay"), target);
    await tab.evaluate(() => { window.takeFrames(); history.back(); });
    const back = await ready();
    assert((await tab.locator("html").getAttribute("lang")).startsWith(lang));
    return { cold, refresh, back, scripts, errors };
  } finally { await context.close(); }
}

function verify({ page, lines, slow, scenario }, result) {
  assert.deepEqual(result.errors, []);
  if (slow) assert(result.scripts > 0);
  const expected = scenario === "receipt" || scenario === "recovery" ? scenario
    : ["session", "badAttempt"].includes(scenario) ? "alert"
    : !lines ? "empty" : page === "cart" ? "lines" : "form";
  for (const frames of [result.cold, result.refresh, result.back].filter(Boolean)) {
    const views = frames.map(f => f.view);
    assert.equal(views.at(-1), expected);
    if (scenario === "retry") assert(views.includes("retry"), "Retry was not visible");
    if (expected === "empty") {
      assert(!views.includes("form") && !views.includes("lines") && !frames.some(f => f.steps), "Filled flash");
    } else {
      assert(!views.includes("empty"), "Empty flash");
    }
    // Both storage areas can be blocked. The cart is empty and the recovery
    // warning must be visible at the same time.
    if (scenario === "blocked" && page === "checkout") assert(frames.at(-1).alert);
    if (["receipt", "recovery"].includes(expected)) {
      assert.deepEqual(views.filter(v => v !== "loading"), [expected]);
    }
    if (!scenario) {
      assert(!frames.some(f => f.alert), "Unexpected warning");
      assert(frames.every(f => f.top === frames.at(-1).top), "Main moved");
    }
  }
}

const jobs = [];
for (const engine of Object.keys(browsers)) for (const width of Object.keys(sizes).map(Number))
  for (const lang of ["en", "sw"]) for (const slow of [false, true])
    for (const page of ["cart", "checkout"]) for (const lines of [0, 1, 20])
      jobs.push({ engine, width, lang, page, lines, slow });
for (const engine of Object.keys(browsers)) for (const lang of ["en", "sw"]) {
  for (const page of ["cart", "checkout"]) {
    for (const scenario of ["corrupt", "blocked", "retry"]) {
      jobs.push({ engine, lang, page, width: 390, lines: scenario === "retry" ? 1 : 0, scenario });
    }
  }
  for (const scenario of ["session", "badAttempt", "receipt", "recovery"]) {
    jobs.push({ engine, lang, page: "checkout", width: 390, lines: 1, scenario });
  }
}
const total = jobs.length;
let done = 0;
async function worker() {
  while (jobs.length) {
    const job = jobs.shift();
    try {
      const result = await run(job);
      appendFileSync(out, JSON.stringify({ ...job, ...result }) + "\n");
      verify(job, result);
    } catch (e) {
      console.error(job, e.message.slice(0, 240));
      process.exitCode = 1;
    }
    if (++done % 8 === 0 || done === total) console.log(done + "/" + total);
  }
}
try { await Promise.all(Array.from({ length: 8 }, worker)); }
finally { await Promise.all(Object.values(browsers).map(b => b.close())); }
