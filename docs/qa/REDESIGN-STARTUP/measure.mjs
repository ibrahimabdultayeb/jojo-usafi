import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3402";
const database = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, database);
const phase = process.argv[2];
assert.ok(["before", "after", "main", "combined"].includes(phase));
const integrated = phase === "main" || phase === "combined";
const routes = { shop: "/shop", product: "/product/ozone-liquid-laundry-detergent-white-breeze-1500ml", home: "/", cart: "/cart", checkout: "/checkout" };
const skus = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");
const key = "jojo-usafi.cart.v1";
const controls = {
  shop: (integrated ? '[data-shop-grid]:not([inert] *) > [data-family]' : '.product-tile') + ' [data-open=false] > button[aria-busy=false]:enabled',
  home: '.showroom-shelf-card [data-open=false] > button[aria-busy=false]:enabled',
  product: '.pdp-add-row > button[aria-busy=false]:enabled',
  cart: '[data-checkout-bar] a[href$="/checkout"]',
  checkout: '[data-checkout-bar] button:enabled',
};

async function measure(browser, engine, name, lang, lines) {
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2,
    hasTouch: true, isMobile: true, serviceWorkers: "block", locale: "en-GB", timezoneId: "Africa/Dar_es_Salaam" });
  try {
    await context.route("**/*", async route => {
      const req = route.request();
      if (![origin, database].includes(new URL(req.url()).origin)) return route.abort();
      if (engine === "webkit" && req.resourceType() === "document") {
        const response = await route.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        headers["content-security-policy"] = headers["content-security-policy"].replace(/upgrade-insecure-requests;?/g, "");
        return route.fulfill({ response, headers });
      }
      return route.continue();
    });
    await context.addInitScript(({ lang, key, seed }) => {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      localStorage.setItem(key, JSON.stringify(seed.map(sku => ({ sku, quantity: 1 }))));
      window.startupObservation = { long: [], shifts: [] };
      for (const type of ["longtask", "layout-shift"]) {
        if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
        new PerformanceObserver(list => {
          for (const e of list.getEntries()) {
            if (type === "longtask") window.startupObservation.long.push([e.startTime, e.duration]);
            else if (!e.hadRecentInput) window.startupObservation.shifts.push([e.startTime, e.value]);
          }
        }).observe({ type, buffered: true });
      }
    }, { lang, key, seed: skus.slice(0, lines) });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    if (engine === "chromium") {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 94000 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const url = origin + (lang === "sw" ? "/sw" : "") + (name === "home" && lang === "sw" ? "" : routes[name]);
    const response = await page.goto(url, { waitUntil: "commit", timeout: 60000 });
    assert.equal(response.status(), 200);
    const add = ["home", "shop", "product"].includes(name);
    const selector = add || lines ? controls[name] : 'main .storefront-action[href$="/shop"]';
    const control = page.locator(selector).first();
    await control.waitFor({ state: "visible", timeout: 18000 });
    if (add) {
      await control.evaluate(el => el.click());
      await page.waitForFunction(({ key, lines }) =>
        JSON.parse(localStorage.getItem(key)).reduce((sum, line) => sum + line.quantity, 0) === lines + 1,
        { key, lines }, { timeout: 10000 });
    }
    const action = await page.evaluate(() => performance.now());
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    assert.deepEqual(errors, []);
    const result = await page.evaluate(action => {
      const initial = new Set([...document.scripts].filter(el => el.src && el.hasAttribute("async")).map(el => el.src));
      const resources = performance.getEntriesByType("resource");
      const scripts = resources.filter(e => e.name.split("?")[0].endsWith(".js"));
      const file = e => new URL(e.name).pathname.replace("/_next/static/chunks/", "");
      const sizes = rows => rows.reduce((sum, e) => sum + e.encodedBodySize, 0);
      const early = scripts.filter(e => e.responseEnd <= action);
      const linked = scripts.filter(e => initial.has(e.name));
      const tasks = window.startupObservation.long.filter(([t]) => t <= action);
      const cls = PerformanceObserver.supportedEntryTypes.includes("layout-shift")
        ? window.startupObservation.shifts.reduce((s, [,v]) => s + v, 0) : null;
      return { documentBytes: performance.getEntriesByType("navigation")[0]?.encodedBodySize,
        actionMs: Math.round(action), earlyBytes: sizes(early), scriptTagBytes: sizes(linked),
        scriptBytes: sizes(scripts), otherThanScriptTagsBytes: sizes(scripts.filter(e => !initial.has(e.name))),
        rscRequests: resources.filter(e => e.name.includes("_rsc=")).length, cls,
        longTasks: tasks.length, longestMs: Math.max(0,...tasks.map(t=>t[1])),
        blockingMs: tasks.reduce((sum,[,d])=>sum+Math.max(0,d-50),0),
        chunks: scripts.map(e => [file(e), e.encodedBodySize, Math.round(e.responseEnd), initial.has(e.name)]) };
    }, action);
    if (engine === "chromium") assert.ok(result.earlyBytes > 0);
    return { engine, name, lang, lines, ...result };
  } finally { await context.close(); }
}

const log = new URL(phase + ".jsonl", import.meta.url);
const done = fs.existsSync(log) ? fs.readFileSync(log, "utf8").trim().split("\n").filter(Boolean).map(JSON.parse) : [];
for (const [engine, driver] of Object.entries(integrated ? { chromium } : { chromium, webkit })) {
  const browser = await driver.launch();
  try {
    for (let round = 0; round < 2; round++) for (const lines of [0,20]) for (const lang of ["en","sw"]) {
      for (const name of integrated ? ["shop","product","home"] : Object.keys(routes)) {
        if (process.argv[3] && round !== Number(process.argv[3])) continue;
        if (done.some(r => r.engine === engine && r.name === name && r.lang === lang && r.lines === lines && r.round === round)) continue;
        console.log(engine, round, lines, lang, name);
        const result = await measure(browser, engine, name, lang, lines);
        fs.appendFileSync(log, JSON.stringify({ round, ...result }) + "\n");
      }
    }
  } finally { await browser.close(); }
}
