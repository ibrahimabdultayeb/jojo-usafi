// Local read-only production build. Example: node tests/qa/mobile-rotation-stress.mjs chromium 6
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const [engine, cpu, rounds = "4", only = "", area = "both"] = process.argv.slice(2);
const rate = Number(cpu);
assert(["chromium", "webkit"].includes(engine) && [4, 6, 10].includes(rate));
const origin = "http://127.0.0.1:3406";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const policy = (await fetch(origin, { redirect: "error" })).headers.get("content-security-policy");
assert(policy?.includes(db));
const browser = await ({ chromium, webkit })[engine].launch();
const dimensions = [[744, 1133], [700, 1080], [744, 1133], [768, 1024], [744, 1133], [834, 1194]];
const scenarios = ["still", "loading", "swipe", "double", "slow"];
assert(["both", "home", "shop"].includes(area));
const results = [];
const issues = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function localOnly(route) {
  const request = route.request();
  const url = new URL(request.url());
  const asset = url.pathname === "/_next/image" && url.searchParams.get("url");
  if (![origin, db].includes(url.origin) || (asset && ![origin, db].includes(new URL(asset, origin).origin))) {
    return route.abort();
  }
  if (url.searchParams.has("rotationTest")) await sleep(200);
  if (engine === "webkit" && request.isNavigationRequest()) {
    // WebKit upgrades even 127.0.0.1 subresources to HTTPS on this HTTP-only server.
    const response = await route.fetch({ maxRedirects: 0 });
    const headers = response.headers();
    if (headers["content-security-policy"]) headers["content-security-policy"] = headers["content-security-policy"].replace("upgrade-insecure-requests", "");
    return route.fulfill({ response, headers });
  }
  return route.continue();
}

// Run observations inside the page to avoid waiting on every automation round trip.
function instrument({ locale, load }) {
  localStorage.setItem("jojo-usafi.locale.v1", locale);
  sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
  const q = s => document.querySelector(s);
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const shelf = () => q(".showroom-shelf-rail");
  const stage = () => q(".need-stage");
  const active = () => q(".need-slide[data-active] a")?.getAttribute("href");
  const rect = el => el.getBoundingClientRect();
  const grid = () => q("[data-shop-grid]:not([inert] *)");
  const getCard = target => target === "need" ? stage().children[1].querySelector("a")
    : target === "shop" ? grid().querySelectorAll(":scope > [data-family]")[10] : shelf().children[2];
  const scroll = (el, y) => window.scrollBy({ top: rect(el).top - y, behavior: "instant" });
  const position = (el, n) => rect(el.children[n]).left - rect(el.children[0]).left;
  let item, identity, assets, target, log = [], turns = 0;
  const info = () => {
    const card = getCard(target);
    const { x, y, width, height } = rect(card);
    const id = target === "need" ? active() : target === "shop"
      ? card.querySelector("a[aria-label]").getAttribute("href") : card.querySelector("[data-family]").dataset.sku;
    const visible = y + height > 130 && y < innerHeight - 70 && x < innerWidth - 30 && x + width > 30;
    const dot = target !== "need" || q(".need-bars").children[1].hasAttribute("aria-current");
    return { visible, dot, id, x: Math.round(x), y: Math.round(y), w: innerWidth, h: innerHeight,
      scroll: Math.round(scrollY), left: target === "shop" ? 0 : (target === "shelf" ? shelf() : stage()).scrollLeft };
  };
  function trace(type) {
    if (target && log.length < 45) log.push([Math.round(performance.now()), type, innerWidth, Math.round(scrollY),
      stage()?.scrollLeft, shelf()?.scrollLeft, active()]);
  }
  addEventListener("resize", () => trace("resize"));
  addEventListener("scroll", () => trace("scroll"), true);

  // No CDP in WebKit. Occupy (rate - 1) / rate of each short interval.
  // This stresses frame scheduling, it isn't a native change in CPU speed.
  let busy = false;
  function work() {
    if (!busy || !load) return;
    const until = performance.now() + (load - 1) * 5;
    while (performance.now() < until) { /* intentional main-thread load */ }
    setTimeout(work, 5);
  }

  window.rotation = {
    async start(name, scenario) {
      target = name;
      log = [];
      item = getCard(name);
      const anchor = name === "need" ? q("#shop-by-need") : name === "shop" ? item : shelf();
      const y = name === "need" ? 65 : name === "shop" ? innerHeight * .33 : 145;
      const rail = name === "shelf" ? shelf() : name === "need" ? stage() : null;
      const index = name === "shelf" ? 2 : 1;
      // A new gesture makes this setup independent of the preceding turn.
      anchor.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
      scroll(anchor, y + (scenario === "swipe" && !rail ? 95 : 0));
      if (rail) rail.scrollTo({ left: position(rail, scenario === "swipe" ? index - 1 : index), behavior: "instant" });
      for (let i = 0; i < 4; i++) await frame();
      if (scenario === "loading") {
        const stamp = "?rotationTest=" + turns++;
        const font = new FontFace("Rotation" + turns, "url(/showroom/manrope.woff2" + stamp + ")");
        document.fonts.add(font);
        anchor.style.fontFamily = font.family + ", sans-serif";
        const image = anchor.querySelector("img");
        const src = new URL(image.currentSrc || image.src, location.href);
        src.searchParams.set("rotationTest", turns);
        image.removeAttribute("srcset");
        image.loading = "eager";
        image.src = src.href;
        // A picture can switch sources at the breakpoint, invalidating an
        // in-flight decode. Decode the ultimately selected image after resize.
        const source = image.closest("picture")?.querySelector("source");
        if (source) {
          const small = new URL(source.srcset, location.href);
          small.searchParams.set("rotationTest", turns);
          source.srcset = small.href;
        }
        assets = { font: font.load(), image };
      }
      if (scenario === "swipe") {
        // Last sample of an in-flight drag. Turn before scrollend, with the
        // new item past the midpoint.
        anchor.dispatchEvent(new Event("touchmove", { bubbles: true }));
        if (rail) rail.scrollTo({ left: position(rail, index), behavior: "instant" });
        else scroll(anchor, y);
        await frame();
      } else {
        for (let n = 0; name === "need" && !active()?.includes("kitchen") && n < 18; n++) await frame();
        if (!info().visible || (name === "need" && !active()?.includes("kitchen"))) throw Error("setup " + JSON.stringify(info()));
      }
      identity = name === "need" ? item.getAttribute("href") : info().id;
      trace("start");
      if (load && !busy) { busy = true; work(); }
      return info();
    },
    async finish(expectedWidth) {
      if (assets) {
        await assets.font;
        await frame();
        await assets.image.decode();
        trace("loaded");
        assets = undefined;
      }
      // Wait for geometry and active state to stop changing, independently
      // of the expected answer. A wrong but stationary item still fails.
      // A single overloaded frame can exceed 260ms before resize fires.
      const start = performance.now();
      let same = start, previous = "", result, stableFrames = 0;
      do {
        await frame();
        // A 12/24 transition can leave the outgoing grid stationary but
        // hidden. Measure only the active server slice, regardless of SKU.
        if (target === "shop") {
          const current = grid();
          const expected = matchMedia("(min-width: 1024px)").matches ? 24 : 12;
          if (!current || current.childElementCount !== expected || getComputedStyle(current).visibility === "hidden") {
            if (performance.now() - start > 30000) throw Error("Shop grid did not settle at " + expectedWidth);
            stableFrames = 0;
            previous = "";
            continue;
          }
        }
        result = info();
        const key = JSON.stringify(result);
        stableFrames = key === previous ? stableFrames + 1 : 0;
        if (key !== previous) { same = performance.now(); previous = key; }
        if (performance.now() - start > 30000) throw Error("no stable geometry at " + expectedWidth + " " + previous);
      } while (result?.w !== expectedWidth || stableFrames < 3 || performance.now() - start < 260 || performance.now() - same < 110);
      if (!result.visible || result.id !== identity || !result.dot) return { result, log };
      return null;
    },
    end() { busy = false; target = null; },
  };
}

async function run(locale, motion, shop) {
  const page = await browser.newPage({ isMobile: true, hasTouch: true, serviceWorkers: "block",
    reducedMotion: motion, viewport: { width: 744, height: 1133 } });
  const errors = [];
  let phase = "startup";
  page.on("pageerror", e => errors.push(phase + " " + e.message));
  await page.route("**/*", localOnly);
  await page.addInitScript(instrument, { locale, load: engine === "webkit" ? rate : 0 });
  const set = (width, height) => page.setViewportSize({ width, height });
  const finish = w => page.evaluate(width => window.rotation.finish(width), w);
  const path = (locale === "sw" ? "/sw" : "") + (shop ? "/shop" : "");
  try {
    await page.goto(origin + path, { timeout: 60000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(shop => shop ? history.state?.shopEntry && document.querySelectorAll("[data-shop-grid]:not([inert] *) > [data-family]").length === 12
      : document.querySelector(".need-slide")?.getAttribute("aria-hidden") === "false" && document.querySelector(".surfex-player"), shop);
    await sleep(850);
    if (engine === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    }
    for (const target of shop ? ["shop"] : ["need", "shelf"]) {
      for (const scenario of scenarios) {
        if (only && only !== "all" && !only.includes(scenario)) continue;
        for (let i = 0; i < Number(rounds); i++) {
          const offset = (rate === 4 ? 0 : rate === 6 ? 2 : 4);
          const [w, h] = dimensions[(i + offset) % dimensions.length];
          if (page.viewportSize().width !== w) { await set(w, h); await sleep(300); }
          phase = target + " " + scenario;
          const initial = await page.evaluate(([t, s]) => window.rotation.start(t, s), [target, scenario]);
          const record = (side, failure) => {
            const row = { engine, rate, locale, motion, target, scenario, w, h, side, failure: !!failure };
            results.push(row);
            console.log(JSON.stringify(failure ? { ...row, initial, ...failure } : row));
          };
          if (scenario === "slow") { await set(998, w + 22); await sleep(170); await set(1024, w + 15); await sleep(80); }
          await set(h, w);
          if (scenario === "double") await sleep(38);
          else record("wide", await finish(h));
          if (scenario === "slow") { await set(1016, h - 20); await sleep(175); await set(w + 18, h - 10); await sleep(80); }
          await set(w, h);
          record(scenario === "double" ? "roundtrip" : "portrait", await finish(w));
          await page.evaluate(() => window.rotation.end());
        }
      }
    }
    if (errors.length) issues.push({ path, motion, errors });
  } finally {
    await page.close();
  }
}
try {
  for (const shop of [false, true]) {
    if (area !== "both" && shop !== (area === "shop")) continue;
    await Promise.all(["en", "sw"].flatMap(locale => ["reduce", "no-preference"].map(motion => run(locale, motion, shop))));
  }
  const failures = results.filter(r => r.failure).length;
  console.log("TOTAL", results.length, "FAIL", failures);
  assert.deepEqual(issues, []);
  if (failures) process.exitCode = 1;
} finally {
  await browser.close();
}
