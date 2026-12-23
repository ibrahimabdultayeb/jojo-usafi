// Local only. Start the production build on 3406 with Use-LocalSupabase.ps1.
// node tests/qa/cart-checkout-loading.mjs <new output.jsonl> [repeats] [workers] [--back-to-cart]
import { chromium, webkit } from "playwright";
import { appendFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

const site = "http://127.0.0.1:3406";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const csp = (await fetch(site, { redirect: "manual" })).headers.get("content-security-policy");
assert(csp?.includes("127.0.0.1:54321") && !/supabase\.(co|in)/.test(csp));
const [, , out, repeatArg = "3", workersArg = "6"] = process.argv;
const repeats = Number(repeatArg), workers = Number(workersArg);
assert(Number.isInteger(repeats) && repeats > 0 && Number.isInteger(workers) && workers > 0);
writeFileSync(out, "", { flag: "wx" });
const sizes = { 320: 568, 390: 844, 768: 1024, 820: 1180, 1440: 900 };
// Same SKU sequence as REDESIGN-STARTUP/layout.mjs.
const skus = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");

function trace({ cart, lang }) {
  localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
  localStorage.setItem("jojo-usafi.locale.v1", lang);
  sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
  const frames = [], shifts = [];
  let last, count = 0;
  const time = () => Math.round(performance.now());
  const round = n => Math.round(n * 10) / 10;
  const $ = sel => document.querySelector(sel);
  if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) shifts.push({
        t: Math.round(e.startTime), score: +e.value.toFixed(6), input: e.hadRecentInput,
        sources: e.sources.map(s => {
          const el = s.node?.nodeType === 3 ? s.node.parentElement : s.node;
          const box = r => [r.x, r.y, r.width, r.height].map(round);
          return [el?.id || el?.classList?.[1] || el?.classList?.[0] || el?.tagName,
          el?.closest?.(".checkout-page,.cart-page,.showroom-header")?.className.split(" ").slice(0, 3).join(" "),
          box(s.previousRect), box(s.currentRect)];
        })
      });
    }).observe({ type: "layout-shift", buffered: true });
  }
  const at = sel => {
    const el = $(sel);
    if (!el?.getClientRects().length) return null;
    const r = el.getBoundingClientRect();
    return [round(r.top + scrollY), round(r.height)];
  };
  // Layout coordinates deliberately ignore the approved row transforms.
  function photoY(el) {
    let y = 0;
    for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
    return y;
  }
  const paint = () => {
    requestAnimationFrame(paint);
    const main = $("#main");
    if (!main) return;
    count++;
    const photos = [...main.querySelectorAll(".cart-line .cart-photo")].slice(0, 6);
    const bar = $("[data-checkout-bar]")?.getBoundingClientRect();
    const dock = $('[data-qa="mobile-dock"]')?.getBoundingClientRect();
    const page = at(".checkout-page") ? "checkout" : at(".cart-page") ? "cart" : "other";
    const sample = {
      path: location.pathname.split("/").pop(), page, y: round(scrollY),
      main: at("#main"), header: at(".showroom-header"), slim: at(".checkout-header"),
      steps: at(".checkout-progress"), field: at("#fullName"), heading: at(".cart-heading"),
      note: at(".checkout-summary > p:last-child"),
      loader: at("#main .section-loader"), lattice: !!$("#main .lattice-loader"),
      mark: $(".workspace-loader-route")?.dataset.purchaseRoute, meta: !!$('link[rel="canonical"]'),
      route: !!at(".workspace-loader-route"), overlay: at(".workspace-loader-overlay .section-loader"),
      bottom: round(bar?.height || dock?.height || 0),
      reserve: document.documentElement.style.getPropertyValue("--bottom-bar-h"),
      rows: photos.map(photoY), lines: main.querySelectorAll(".cart-line,.purchase-items > li").length,
    };
    const state = JSON.stringify(sample);
    if (state !== last) { frames.push({ t: time(), ...sample }); last = state; }
  };
  requestAnimationFrame(paint);
  window.loadTrace = () => ({ frames, shifts, count, t: time(), epoch: performance.timeOrigin });
}
async function visit(job) {
  const { engine, width, lang, lines, slow, first } = job;
  const mobile = width < 1024;
  const context = await browsers[engine].newContext({
    viewport: { width, height: sizes[width] }, hasTouch: mobile, isMobile: mobile,
    serviceWorkers: "block", deviceScaleFactor: mobile ? 2 : 1,
  });
  const errors = [];
  try {
    await context.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      if (![site, db].includes(url.origin)) return route.abort();
      if (url.pathname === "/api/events") return route.fulfill({ status: 204 });
      if (engine === "chromium" || (!slow && req.resourceType() !== "document")) return route.continue();
      // WebKit cannot exempt loopback HTTP from upgrade-insecure-requests.
      // Approximate a slow connection per response without modifying page timers.
      try {
        const response = await route.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace(/;?\s*upgrade-insecure-requests/, "");
        if (slow) {
          const bytes = Number(headers["content-length"]) || (await response.body()).length;
          await wait(150 + bytes / 200);
        }
        await route.fulfill({ response, headers });
      } catch (e) {
        if (context.pages().length) { errors.push(e.message.split("\n")[0]); await route.abort().catch(() => { }); }
      }
    });
    await context.addInitScript(trace, { cart: skus.slice(0, lines).map(sku => ({ sku, quantity: 1 })), lang });
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    page.on("requestfailed", req => {
      if (req.resourceType() === "stylesheet" && req.url().startsWith(site)) {
        errors.push("Stylesheet failed: " + req.failure()?.errorText);
      }
    });
    page.on("console", msg => {
      if (/hydrat|Minified React error|did not match/i.test(msg.text())) errors.push(msg.text().slice(0, 160));
    });
    page.on("pageerror", e => errors.push(e.message.slice(0, 160)));
    if (engine === "chromium" && slow) {
      const session = await context.newCDPSession(page);
      await session.send("Network.enable");
      await session.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 94000 });
      await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const path = p => site + (lang === "sw" ? "/sw/" : "/") + p;
    const next = first === "cart" ? "checkout" : "cart";
    const ready = async name => {
      await page.waitForFunction(url => location.href === url, path(name));
      await page.waitForFunction(([name, lines, mobile]) => {
        const sel = name === "cart" ? ".cart-line" : ".purchase-items > li";
        const btn = mobile ? "[data-checkout-bar] :is(button,a)" : name === "cart" ? '.cart-page a[href$="/checkout"]' : '#checkout-form button[type=submit]';
        return document.querySelectorAll(sel).length === lines &&
          document.querySelector(btn)?.offsetHeight > 0 && !document.querySelector(btn)?.disabled &&
          !document.querySelector(".workspace-loader-overlay,.workspace-loader-route,main .section-loader") &&
          (name === "cart" || (sessionStorage.getItem("jojo-usafi.checkout-draft.v1") && document.querySelector("#fullName")?.offsetHeight));
      }, [name, lines, mobile]);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(slow ? 1050 : 750);
      assert.equal(await page.locator("html").getAttribute("lang").then(s => s.slice(0, 2)), lang);
    };
    await page.goto(path(first), { waitUntil: "domcontentloaded" });
    await ready(first);
    const cold = await page.evaluate(() => window.loadTrace());
    const link = page.locator(first === "cart" ? '[data-checkout-bar] a[href$="/checkout"], main a[href$="/checkout"]' : '.checkout-header a[href$="/cart"],main .storefront-breadcrumbs a[href$="/cart"]').filter({ visible: true }).first();
    // A WebKit tap can cancel the pending navigation on Windows. Activate the same link by click.
    if (mobile && engine === "chromium") await link.tap(); else await link.click();
    await ready(next);
    const all = await page.evaluate(() => window.loadTrace());
    assert.equal(cold.epoch, all.epoch, "expected in-site navigation");
    assert.equal(all.frames.at(-1).page, next);
    return { ...job, errors, click: cold.t, ...all };
  } finally { await context.close(); }
}

function verify(result) {
  const { frames, width, lines } = result;
  assert(!result.errors.length, result.errors.join(", "));
  for (const name of ["cart", "checkout"]) {
    const current = frames.filter(f => f.path === name && (f.route || f.page === name));
    const ready = current.at(-1);
    assert(current.every(f => !f.route || f.mark === "/" + name), name + " loader missing its destination");
    assert(ready && !ready.route && !ready.loader && ready.lines === lines, name + " did not settle");
    assert(current.every(f => Math.abs(f.main[0] - ready.main[0]) < 1), name + " moved while loading");
    const centers = current.filter(f => f.loader && (f.route || name === "cart")).map(f => f.loader[0] + f.loader[1] / 2);
    if (name !== result.first) {
      for (const f of frames) if (f.overlay) centers.push(f.overlay[0] + f.overlay[1] / 2);
    }
    if (centers.length) assert(Math.max(...centers) - Math.min(...centers) < 1, name + " loader moved");
    if (name === "checkout") {
      assert(current.filter(f => f.note).every(f => f.note[0] === ready.note?.[0]), "Payment note moved");
      assert(current.filter(f => f.field).every(f => f.field[0] === ready.field[0]), "First input moved");
    }
    if (width < 1024) {
      assert.equal(ready.bottom, 69, "68px bar and its border");
      if (name === "checkout") {
        assert.equal(ready.main[0], 0);
        assert(current.filter(f => f.slim).every(f => f.slim[0] === 0 && f.slim[1] === 56), "Checkout header moved");
        assert(ready.slim && ready.steps);
        assert(current.filter(f => f.steps).every(f => f.steps[0] === ready.steps[0]), "Progress moved");
      }
    }
    if (name === "cart") {
      assert(current.filter(f => f.heading).every(f => f.heading[0] === ready.heading[0]), "Cart title moved");
      for (const f of current) {
        // Integer offsetParent rounding can differ by 1px during a transform.
        assert(f.rows.every((top, i) => Math.abs(top - ready.rows[i]) <= 1), "Cart photo moved");
      }
    }
  }
}

const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
const jobs = [];
if (process.argv.includes("--back-to-cart")) {
  for (let rep = 1; rep <= repeats; rep++) for (const width of [320, 768, 820])
    jobs.push({ rep, width, engine: "chromium", lang: "en", first: "checkout", lines: 1, slow: true });
} else {
  for (let rep = 1; rep <= repeats; rep++) for (const width of Object.keys(sizes).map(Number))
    for (const lang of ["en", "sw"]) for (const first of ["cart", "checkout"])
      for (const lines of [20, 1]) for (const slow of [true, false]) for (const engine of Object.keys(browsers))
        jobs.push({ rep, width, lang, first, lines, slow, engine });
}
let completed = 0;
const total = jobs.length;
async function worker() {
  while (jobs.length) {
    const job = jobs.shift();
    try {
      const result = await visit(job);
      appendFileSync(out, JSON.stringify(result) + "\n");
      try { verify(result); } catch (e) { console.error(job, e.message); process.exitCode = 1; }
    } catch (e) {
      appendFileSync(out, JSON.stringify({ ...job, failed: e.message.slice(0, 280) }) + "\n");
      console.error(job, e.message.slice(0, 280));
      process.exitCode = 1;
    }
    if (++completed % 8 === 0) console.log(completed + "/" + total);
  }
}
try { await Promise.all(Array.from({ length: workers }, worker)); }
finally { await Promise.all(Object.values(browsers).map(b => b.close())); }
