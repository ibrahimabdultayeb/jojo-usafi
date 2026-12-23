// Local production server on 3405 after Use-LocalSupabase.ps1. No checkout or account actions.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium, webkit } from "playwright";
import sharp from "sharp";

const origin = "http://127.0.0.1:3405";
const database = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, database);
const sizes = [[320, 568], [390, 844], [768, 1024], [1440, 900]];
// Preserve the owner and original navigation captures when recording compact tiles.
const evidence = name => new URL("../REDESIGN-NAV/compact-" + name, import.meta.url);
const rows = ["case,action,ms,x,y,blueX,greenX,firstOpacity,secondOpacity"];

async function prepare(page, engine, locale) {
  page.setDefaultTimeout(8000);
  await page.route("**/*", async route => {
    const req = route.request();
    if (![origin, database].includes(new URL(req.url()).origin)) return route.abort();
    if (engine === webkit && req.resourceType() === "document") {
      const response = await route.fetch({ maxRedirects: 0 });
      const headers = response.headers();
      const key = "content-security-policy";
      if (headers[key]) headers[key] = headers[key].replace(/upgrade-insecure-requests;?/g, "");
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await page.addInitScript(lang => {
    localStorage.setItem("jojo-usafi.locale.v1", lang);
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([
      { sku: "EP01-A02", quantity: 1 }, { sku: "EP05-A03", quantity: 1 },
    ]));
    window.arrowEvents = [];
    for (const type of ["animationstart", "animationend", "animationcancel"]) {
      document.addEventListener(type, e => {
        if (e.target.closest("[data-arrow-swap]")) window.arrowEvents.push([type, e.elapsedTime]);
      });
    }
  }, locale);
  const response = await page.goto(origin + (locale === "sw" ? "/sw" : "/"));
  assert.equal(response.status(), 200);
  await page.waitForFunction(() => sessionStorage.getItem("jojo-usafi.locale.applied.v1"));
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  assert.deepEqual(await page.evaluate(() => window.arrowEvents), []);
}

async function record(page, action) {
  await page.evaluate(action => {
    const arrow = action === "arrow";
    const round = n => Math.round(n * 100) / 100;
    const start = performance.now();
    window.frames = [];
    function tick() {
      const t = Math.round(performance.now() - start);
      const panel = document.querySelector(".slide-over-panel");
      if (panel) {
        if (arrow) {
          const icon = panel.querySelector("[data-arrow-swap] svg");
          const matrix = new DOMMatrix(getComputedStyle(icon).transform);
          if (icon.getAnimations().length) window.frames.push([t, round(matrix.m41), round(matrix.m42)]);
        } else {
          const box = panel.getBoundingClientRect();
          const layers = document.querySelectorAll(".drawer-layer");
          const items = panel.querySelectorAll("[data-drawer-item]");
          window.frames.push([t, round(box.x), round(box.y),
            ...Array.from(layers, el => round(el.getBoundingClientRect().x)),
            ...Array.from(items).slice(0, 2).map(el => round(Number(getComputedStyle(el).opacity)))]);
        }
      }
      window.frameId = requestAnimationFrame(tick);
    }
    tick();
  }, action);
}

async function finish(page, name, action, direction) {
  const frames = await page.evaluate(() => {
    cancelAnimationFrame(window.frameId);
    return window.frames;
  });
  assert.ok(frames.length >= 5, action + " missing samples");
  const x = frames.map(f => f[1]);
  assert.ok(new Set(x).size >= 5, action + " missing motion");
  for (let i = 1; i < x.length; i++) {
    assert.ok((x[i] - x[i - 1]) * direction >= -0.1, action + " reversed " + x);
  }
  if (action === "arrow") {
    assert.ok(frames.every(f => Math.abs(f[1] + f[2]) < 0.1));
    assert.ok(x.at(-1) > 15);
  } else {
    assert.ok(frames.every(f => f[2] === 0), "vertical slide");
    if (direction === -1) {
      assert.ok(frames.some(([, x, , blue, green]) => blue < green && green < x), "no layers");
      assert.ok(frames.some(f => f[5] > f[6]), "no stagger");
    }
  }
  for (const f of frames) rows.push([name, action, ...f, ...(f.length === 3 ? ["", "", "", ""] : [])].join(","));
}

async function arrowCheck(page, name) {
  const arrow = page.locator("dialog [data-arrow-swap]").first();
  await arrow.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const box = await arrow.boundingBox();
  const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
  const away = () => page.mouse.move(x + 34, y);
  const enter = () => page.mouse.move(x, y);
  const events = () => page.evaluate(() => window.arrowEvents);
  // A delayed compositor event can arrive after a fixed timeout on a busy runner.
  // Still assert the exact event sequence and the CSS elapsed time below.
  const ended = (expected = 1) => page.waitForFunction(n =>
    window.arrowEvents.filter(([type]) => type === "animationend").length >= n, expected);
  await away();
  await page.waitForTimeout(125);
  await enter();
  await away();
  await page.waitForTimeout(130);
  assert.deepEqual(await events(), [], "sweep or text triggered swap");
  await record(page, "arrow");
  await enter();
  await page.waitForFunction(() => window.arrowEvents.length > 0);
  for (let i = 0; i < 4; i++) {
    await away();
    await page.waitForTimeout(20);
    await enter();
  }
  await ended();
  await finish(page, name, "arrow", 1);
  const one = [["animationstart", 0], ["animationend", 0.62]];
  assert.deepEqual(await events(), one, "pointer jitter replayed swap");
  assert.deepEqual(await arrow.boundingBox(), box);
  await away();
  await page.waitForTimeout(130);
  assert.deepEqual(await events(), one, "leave replayed swap");
  await enter();
  await ended(2);
  assert.deepEqual(await events(), [...one, ...one], "did not rearm");
  await away();

  // WebKit's default Tab order skips links. Use the list's arrow navigation there.
  const webkitList = name.startsWith("webkit");
  await arrow.evaluate(async (el, viaList) => {
    const links = [...el.closest("dialog").querySelectorAll("a[href], button")];
    links[links.indexOf(el.closest("a")) + (viaList ? 1 : -1)].focus();
    if (viaList) await new Promise(resolve => setTimeout(resolve, 720));
    window.arrowEvents = [];
  }, webkitList);
  await page.keyboard.press(webkitList ? "ArrowLeft" : "Tab");
  await ended();
  assert.equal(await arrow.evaluate(el => el.closest("a") === document.activeElement), true);
  assert.deepEqual(await events(), one, "keyboard");
  // Simulate a scroll cancellation. Keep the tap target mounted for this single
  // click to observe the full run and whether the component prevented navigation.
  await arrow.evaluate(el => {
    window.arrowEvents = [];
    const link = el.closest("a");
    link.blur();
    for (const type of ["pointerdown", "pointermove", "pointercancel"]) {
      link.dispatchEvent(new PointerEvent(type, { pointerType: "touch", bubbles: true }));
    }
    link.addEventListener("click", e => {
      window.tapPrevented = e.defaultPrevented;
      e.preventDefault();
      e.stopPropagation();
    }, { once: true });
  });
  await page.waitForTimeout(130);
  assert.deepEqual(await events(), []);
  const tap = await arrow.boundingBox();
  await page.touchscreen.tap(tap.x + tap.width / 2, tap.y + tap.height / 2);
  await ended();
  assert.equal(await page.evaluate(() => window.tapPrevented), false);
  assert.deepEqual(await events(), one, "touch");
}

async function hero(page, width) {
  await page.locator(".showroom-scene").evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(350);
  const products = page.locator(".showroom-stand-product");
  assert.equal(await products.count(), 3);
  for (const product of await products.all()) {
    assert.ok((await product.getAttribute("aria-label"))?.trim());
    assert.match(await product.getAttribute("href"), /\/product\//);
    assert.equal(await product.locator(".showroom-stand-cue").isVisible(), width >= 1024);
    if (width < 1024) {
      assert.ok(await product.evaluate(el => {
        const style = getComputedStyle(el, "::after");
        const rect = el.getBoundingClientRect();
        return parseFloat(style.width) >= 44 && parseFloat(style.height) >= 44 &&
          [-21, 0, 21].every(dx => document.elementFromPoint(rect.x + rect.width / 2 + dx,
            rect.y + rect.height / 2)?.closest("a") === el);
      }), "bottle target");
    }
  }
  if (width < 1024) {
    const image = products.first().locator("img");
    await image.hover({ force: true });
    await page.mouse.down();
    await page.waitForTimeout(170);
    assert.ok(await image.evaluate(el => Number(getComputedStyle(el).opacity) < 1), "pressed");
    await page.mouse.move(1, 1);
    await page.mouse.up();
    await page.waitForTimeout(220);
  }
}

const trigger = (page, id) => page.locator("[data-qa-anchor=" + id + "]:visible").first()
  .evaluate(el => el.click());
const panel = ".slide-over-panel";

async function drawer(page, name, id, width) {
  await record(page, id);
  await trigger(page, id);
  await page.waitForSelector(panel + "[data-settled]");
  await page.waitForTimeout(680);
  await finish(page, name, id + "-in", -1);
  const info = await page.locator(panel).evaluate(el => {
    const { x, width } = el.getBoundingClientRect();
    const controls = [...el.querySelectorAll("button, a[href], summary")].filter(c => c.getClientRects().length);
    const small = controls.filter(c => c.offsetHeight < 44 || c.offsetWidth < 44);
    const overflow = [el, ...el.querySelectorAll("nav, .nav-categories, .cart-drawer-summary, ul, li, a, button")]
      .filter(c => {
        if (!c.matches("[data-category-tile]")) return c.scrollWidth > c.clientWidth + 1 && c.clientWidth > 0;
        // The motif and its glow intentionally bleed beyond the clipped tile.
        // Measure the visible text and arrow instead of that decorative layer.
        if (getComputedStyle(c).overflowX !== "hidden") return true;
        const bounds = c.getBoundingClientRect();
        const label = document.createRange();
        label.selectNodeContents(c.lastElementChild);
        const arrow = c.querySelector("[data-arrow-swap]").getBoundingClientRect();
        const text = label.getBoundingClientRect();
        return text.top < arrow.bottom || [text, arrow].some(rect =>
          !rect.width || !rect.height || rect.left < bounds.left - 1 || rect.right > bounds.right + 1 ||
          rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1);
      });
    return { x, width, small: small.map(c => [c.outerHTML.slice(0, 55), c.offsetWidth, c.offsetHeight]),
      overflow: overflow.map(c => [c.className.slice(0, 30), c.scrollWidth, c.clientWidth]),
      focus: el.contains(document.activeElement), scrollLock: document.documentElement.style.overflowY };
  });
  console.log(name, id, JSON.stringify(info));
  assert.ok(info.focus);
  assert.equal(info.scrollLock, "hidden");
  assert.ok(Math.abs(info.x - (width < 768 ? 44 : width - 464)) < 0.1);
  if (width < 1024) assert.deepEqual(info.small, []);
  assert.deepEqual(info.overflow, []);
  if (id === "cart") assert.equal(await page.locator(".cart-drawer-items li:has(> a)").count(), 2);
  const controls = page.locator(".cart-drawer-items li button, .cart-drawer-summary a");
  const count = await controls.count();
  if (id === "cart" && width < 1024) {
    assert.equal(count, 6, "two controls per row and two footer links");
    assert.equal(await page.locator('.cart-drawer-summary a[href$="/checkout"]').count(), 1);
  }
  if (id === "menu") await arrowCheck(page, name);
  await record(page, id);
  await page.touchscreen.tap(18, 230);
  await page.waitForSelector("dialog[open]:not([data-entered])", { state: "attached" });
  assert.equal(await controls.count(), count, "cart controls disappeared at start of exit");
  await page.waitForSelector(panel, { state: "detached" });
  await finish(page, name, id + "-out", 1);
  await page.waitForFunction(() => !history.state?.jojoPanel && document.documentElement.style.overflowY !== "hidden");
}

async function reduced(page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.documentElement.hasAttribute("data-showroom-reduced"));
  await trigger(page, "menu");
  await page.waitForSelector("dialog[data-instant]");
  assert.equal(await page.locator(".drawer-layer").count(), 0);
  await page.evaluate(() => { window.arrowEvents = []; });
  await page.locator("dialog [data-arrow-swap]").first().evaluate(el => el.closest("a").focus());
  await page.waitForTimeout(180);
  assert.deepEqual(await page.evaluate(() => window.arrowEvents), []);
  await page.keyboard.press("Escape");
  await page.waitForSelector(panel, { state: "detached" });
}

// Additional desktop cues, breakpoint checks and an unmodified touch navigation.
async function cues(page, width) {
  if (width >= 1024) {
    const arrow = page.locator(".showroom-stand-multix [data-arrow-swap]");
    const box = await arrow.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(850);
    assert.deepEqual(await page.evaluate(() => window.arrowEvents), [["animationstart", 0], ["animationend", 0.62]]);
  }
  await page.mouse.move(1, 1);
  await page.evaluate(() => {
    window.arrowEvents = [];
    document.querySelector("#shop-by-need").scrollIntoView({ behavior: "instant" });
  });
  await page.waitForTimeout(600);
  const arrow = page.locator(".need-slide[aria-hidden=false] .need-cta [data-arrow-swap]").first();
  const box = await arrow.boundingBox();
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x - 45, y);
  await page.waitForTimeout(160);
  assert.deepEqual(await page.evaluate(() => window.arrowEvents), []);
  await page.mouse.move(x, y);
  await page.waitForFunction(() => window.arrowEvents.length > 0);
  await page.waitForTimeout(240);
  const offset = await arrow.evaluate(el => {
    const transform = new DOMMatrix(getComputedStyle(el.querySelector("svg")).transform);
    return [transform.m41, transform.m42];
  });
  assert.ok(offset[0] > 0 && offset[1] === 0, "horizontal swap");
  await page.waitForTimeout(530);
  assert.deepEqual(await page.evaluate(() => window.arrowEvents), [["animationstart", 0], ["animationend", 0.62]]);
  const href = await arrow.evaluate(el => el.closest("a").href);
  await page.touchscreen.tap(x, y);
  await page.waitForURL(href);
}

// Capture the visuals on separate runs so screenshots cannot stall the frame sampler.
const illustrations = ["chromium-sw-320", "webkit-en-390", "webkit-sw-768", "chromium-en-1440"];
async function illustrate(page, name) {
  const { width, height } = page.viewportSize();
  const w = width === 1440 ? 420 : width === 768 ? 285 : 222;
  const h = Math.round(w * height / width);
  const sheetWidth = 5 * (w + 10) + 30;
  const layers = [];
  const label = (text, top) => layers.push({ top, left: 20, input: Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetWidth - 40}" height="29">
      <text x="0" y="20" fill="#15365e" font-family="Arial,sans-serif" font-weight="bold" font-size="17">${text}</text>
    </svg>`) });
  const output = async (img, suffix) => writeFileSync(evidence(name + "-" + suffix + ".webp"),
    await img.webp({ quality: 89 }).toBuffer());
  await output(sharp(await page.screenshot()), "hero");
  label(name.replaceAll("-", "  /  ") + " x " + height + "     Menu     /     opening to close", 10);

  for (const id of ["menu", "cart"]) {
    const top = id === "menu" ? 44 : 88 + h;
    if (id === "cart") label("Cart     /     opening to close", top - 34);
    const stills = [];
    await trigger(page, id);
    await page.waitForSelector("dialog[data-entered]");
    const start = Date.now();
    for (const time of [125, 260, 500, 1460]) {
      await page.waitForTimeout(Math.max(0, start + time - Date.now()));
      stills.push(await page.screenshot());
    }
    if (id === "menu") {
      // Sample the browser's own CSS keyframes at fixed times for the enlarged strip.
      const arrow = page.locator("dialog [data-arrow-swap]").first();
      await arrow.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const box = await arrow.boundingBox();
      const x = Math.round(box.x + box.width / 2), y = Math.round(box.y + box.height / 2);
      await page.mouse.move(x, y);
      await page.waitForSelector("dialog [data-playing]");
      const svg = arrow.locator("svg");
      await svg.evaluate(el => el.getAnimations()[0].pause());
      label("Category arrow     /     0 to 620 ms in 77.5 ms steps", 2 * h + 102);
      for (let i = 0; i <= 8; i++) {
        await svg.evaluate((el, ms) => { el.getAnimations()[0].currentTime = ms; }, i * 77.5);
        const img = await page.screenshot({ clip: { x: x - 14, y: y - 14, width: 28, height: 28 } });
        layers.push({ input: await sharp(img).resize(96).toBuffer(), top: 2 * h + 138,
          left: 20 + Math.round(i * (sheetWidth - 136) / 8) });
      }
      await page.mouse.move(2, 2);
      await page.locator("dialog nav").evaluate(el => el.scrollTo({ top: 0, behavior: "instant" }));
    }
    await page.keyboard.press("Escape");
    await page.waitForSelector("dialog[open]:not([data-entered])", { state: "attached" });
    await page.waitForTimeout(235);
    stills.push(await page.screenshot());
    await page.waitForSelector(panel, { state: "detached" });
    for (const [i, shot] of stills.entries()) {
      layers.push({ input: await sharp(shot).resize(w, h).toBuffer(), top, left: 20 + (w + 10) * i });
    }
  }
  await output(sharp({ create: { width: sheetWidth, height: 2 * h + 254, channels: 3,
    background: "#eef4fa" } }).composite(layers), "motion");
}

// A separate throttled pass measures main-thread cadence without screenshot
// overhead or per-frame layout reads. Run alone, without other test workers.
async function pace(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  for (const id of ["menu", "cart", "menu", "cart", "menu", "cart"]) {
    await page.evaluate(() => {
      window.ticks = [];
      function tick(t) {
        if (document.querySelector("dialog[data-entered] .slide-over-panel:not([data-settled])")) {
          window.ticks.push(t);
        }
        window.frameId = requestAnimationFrame(tick);
      }
      window.frameId = requestAnimationFrame(tick);
    });
    await trigger(page, id);
    await page.waitForSelector(panel + "[data-settled]");
    await page.waitForTimeout(700);
    const ticks = await page.evaluate(() => {
      cancelAnimationFrame(window.frameId);
      return window.ticks;
    });
    assert.ok(ticks.length > 2);
    const gaps = ticks.slice(1).map((t, i) => t - ticks[i]).sort((a, b) => a - b);
    console.log(id, {
      fps: Math.round(1000 * gaps.length / (ticks.at(-1) - ticks[0])),
      medianMs: +gaps[Math.floor(gaps.length / 2)].toFixed(1),
      longestMs: +gaps.at(-1).toFixed(1),
    });
    const start = id === "menu" ? await page.locator("dialog [data-arrow-swap]").first().boundingBox()
      : { x: 155, y: 20 };
    for (let i = 0; i < 9; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [{ x: Math.round(start.x + 8), y: Math.round(start.y + 8) + 15 * i }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForSelector(panel, { state: "detached" });
    assert.deepEqual(await page.evaluate(() => window.arrowEvents), [], "swipe triggered an arrow");
  }
}

const mode = process.argv[2] ?? "matrix";
assert.ok(["matrix", "film", "cues", "pace"].includes(mode), "Unknown motion check");
const throttled = mode === "pace";
const film = mode === "film";
const extra = mode === "cues";
for (const engine of throttled || extra ? [chromium] : [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const [width, height] of extra ? [[430, 932], [1023, 1024], [1024, 800], [1920, 1080], [3440, 1440]] : sizes) {
      for (const locale of ["en", "sw"]) {
        const name = [engine.name(), locale, width].join("-");
        if (film && !illustrations.includes(name)) continue;
        if (extra && locale !== "en") continue;
        if (throttled && name !== "chromium-en-390") continue;
        const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, serviceWorkers: "block" });
        try {
          await prepare(page, engine, locale);
          if (throttled) {
            await pace(page);
            continue;
          }
          await hero(page, width);
          if (extra) {
            await cues(page, width);
            console.log("CUES", name);
            continue;
          }
          if (film) {
            await illustrate(page, name);
            console.log("CAPTURED", name);
            continue;
          }
          await drawer(page, name, "menu", width);
          await drawer(page, name, "cart", width);
          await reduced(page);
          console.log("PASS", name);
        } catch (error) {
          console.error(name, error);
          process.exitCode = 1;
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}
if (!process.exitCode && mode === "matrix") writeFileSync(evidence("frames.csv"), rows.join("\n") + "\n");
