// Local public-file fixture only. Usage: node placements.mjs <chromium|webkit> [en|sw]
import assert from "node:assert/strict";
import sharp from "sharp";
import { chromium, webkit } from "playwright";
import { db, origin, localOnly } from "./loopback.mjs";

assert.equal(db, "http://127.0.0.1:3406");
const engine = { chromium, webkit }[process.argv[2]];
assert.ok(engine && (!process.argv[3] || ["en", "sw"].includes(process.argv[3])));
const { products } = await (await fetch(origin + "/api/shelf?mode=search", { redirect: "error" })).json();
const families = Object.values(Object.groupBy(products, p => p.familyId || p.sku));
assert.equal(families.length, 48);
assert.equal(products.length, 95);
const frames = {};
for (const { sku, image } of products) {
  assert.equal(new URL(image.src).origin, db);
  assert.match(image.src, /-primary-[a-f0-9]{8}\.webp$/);
  const data = await (await fetch(image.src, { redirect: "error" })).arrayBuffer();
  const { info } = await sharp(data).flatten({ background: "white" }).trim({ background: "white", threshold: 8 })
    .raw().toBuffer({ resolveWithObject: true });
  frames[image.src] = { sku, x: -info.trimOffsetLeft / image.width, y: -info.trimOffsetTop / image.height,
    w: info.width / image.width, h: info.height / image.height };
}

function measure({ selector, frames, detail }) {
  const results = [];
  for (const area of document.querySelectorAll(selector)) {
    if (!area.offsetWidth) continue;
    const img = area.querySelector("img");
    const r = img?.getBoundingClientRect();
    if (!r?.width || !img.complete || !img.naturalWidth) throw Error("Missing image " + selector);
    const url = new URL(img.currentSrc);
    const frame = frames[url.searchParams.get("url") ?? url.href];
    if (!frame) throw Error("Unexpected source " + url.pathname);
    const box = area.getBoundingClientRect();
    const hero = detail && innerWidth >= 1024;
    const tile = area.classList.contains("product-tile");
    const padding = parseFloat(getComputedStyle(img).paddingLeft);
    const size = hero ? Math.min(r.width, r.height) - 2 * padding : r.width;
    const left = r.x + (r.width - size) / 2 + size * frame.x, right = left + size * frame.w;
    const top = r.y + (r.height - size) / 2 + size * frame.y, bottom = top + size * frame.h;
    let dx = Math.abs((left + right - box.left - box.right) / 2);
    const tag = area.querySelector(tile ? ":scope > div:first-child > span" : "[data-note]")?.getBoundingClientRect();
    const gap = tag?.width ? Math.max(left - tag.right, top - tag.bottom) : null;
    const fill = (bottom - top) / (img.parentElement.getBoundingClientRect().height - (tile ? 60 : 0));
    if (dx > 1 || left < box.left || right > box.right || top < box.top || bottom > box.bottom ||
        (gap !== null && gap <= 0) || (!hero && Math.abs(fill - .9) > .005)) {
      throw Error(JSON.stringify({ sku: frame.sku, selector, innerWidth, dx, gap, fill, left, top, right, bottom }));
    }
    if (detail && area.dataset.current === "true") {
      const stage = area.closest("[data-pdp=gallery]").getBoundingClientRect();
      dx = Math.max(dx, Math.abs((left + right - stage.left - stage.right) / 2));
      if (dx > 1) throw Error("Active slide off centre " + JSON.stringify({ sku: frame.sku, innerWidth, dx }));
    }
    results.push({ sku: frame.sku, dx, top: top - box.top, bottom: bottom - box.top, height: box.height });
  }
  for (const key of ["top", "bottom", "height"]) {
    const values = results.map(r => r[key]);
    if (Math.max(...values) - Math.min(...values) > 1) throw Error("Uneven " + key + JSON.stringify(results));
  }
  return results;
}

const browser = await engine.launch();
try {
  for (const lang of ["en", "sw"]) {
    if (process.argv[3] && process.argv[3] !== lang) continue;
    const page = await browser.newPage({ viewport: { width: 390, height: 900 }, reducedMotion: "reduce",
      isMobile: true, hasTouch: true, serviceWorkers: "block" });
    await localOnly(page, engine);
    await page.addInitScript(l => {
      localStorage.setItem("jojo-usafi.locale.v1", l);
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    }, lang);
    async function go(path) {
      await page.goto(origin + (lang === "sw" ? "/sw" : "") + path, { waitUntil: "load", timeout: 90000 });
      await page.locator(path.startsWith("/product/") ? "[data-pdp=slide][data-current=true] img" : ".showroom-shelf-card [data-family]").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
    }
    const widths = [320, 390, 430, 640, 768, 820, 844, 1023];
    const desktop = [1024, 1440, 1920];
    const seen = new Map([...widths, ...desktop].map(w => [w, new Set()]));
    let worst = 0;
    async function inspect(selector, detail = false, sizes = widths) {
      const items = page.locator(selector);
      // Scroll the stage, never a hidden neighbour inside the translated rail.
      const target = detail ? page.locator("[data-pdp=gallery]") : items.first();
      await target.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center" }));
      // Home defers off-screen photos until each card enters the rail viewport.
      if (!detail) {
        for (const card of await items.all()) {
          await card.evaluate(el => el.scrollIntoView({ behavior: "instant", block: "center", inline: "center" }));
          await card.locator("img").first().waitFor({ state: "visible" });
        }
      }
      for (const width of sizes) {
        await page.setViewportSize({ width, height: width === 844 ? 390 : 900 });
        await page.waitForFunction(w => innerWidth === w, width);
        await page.waitForFunction(s => {
          const visible = [...document.querySelectorAll(s)].filter(el => el.offsetWidth);
          return visible.length && visible.every(el => {
            const img = el.querySelector("img");
            if (img && img.loading !== "eager") img.loading = "eager";
            return img?.offsetWidth && img.complete && img.naturalWidth > 0;
          });
        }, selector);
        // A responsive source switch can finish one frame after its containing
        // block changes size. Wait for decode and stable layout before sampling.
        await page.evaluate(async s => {
          const areas = [...document.querySelectorAll(s)].filter(el => el.offsetWidth);
          const imgs = areas.map(el => el.querySelector("img"));
          let previous, stable = 0;
          for (let i = 0; i < 60; i++) {
            await new Promise(resolve => requestAnimationFrame(resolve));
            const current = [...areas, ...imgs].map(el => {
              const { x, y, width, height } = el.getBoundingClientRect();
              return [x, y, width, height].join(",");
            }).join("|");
            stable = previous === current ? stable + 1 : 0;
            if (stable >= 3 && imgs.every(img => img.complete && img.naturalWidth)) {
              // Changing the srcset candidate cancels an in-flight decode.
              const sources = imgs.map(img => img.currentSrc);
              try {
                await Promise.all(imgs.map(img => img.decode()));
              } catch (error) {
                if (imgs.every((img, j) => img.complete && img.currentSrc === sources[j])) throw error;
                stable = 0;
                continue;
              }
              if (imgs.every((img, j) => img.currentSrc === sources[j])) return;
              stable = 0;
            }
            previous = current;
          }
          throw Error("Photo layout did not settle");
        }, selector);
        const data = await page.evaluate(measure, { selector, frames, detail });
        assert.ok(data.length);
        for (const { dx, sku } of data) {
          worst = Math.max(worst, dx);
          if (detail) seen.get(width).add(sku);
        }
      }
    }
    await go(lang === "sw" ? "" : "/");
    await inspect(".showroom-shelf-card [data-family]");
    for (const [index, family] of families.entries()) {
      await page.setViewportSize({ width: 390, height: 900 });
      await go("/product/" + family[0].slug);
      await inspect("[data-pdp=slide]", true);
      if (index === 0) await inspect("[data-pdp=rail] [data-family]");
      for (const [i, product] of family.entries()) {
        await page.setViewportSize({ width: 1024, height: 900 });
        if (i) await go("/product/" + product.slug);
        await inspect("[data-pdp=slide][data-current=true]", true, desktop);
        if (!i && !index) await inspect(".pdp-related .product-tile", false, desktop);
      }
      if ((index + 1) % 12 === 0) console.log(lang, index + 1, "families", worst);
    }
    for (const [w, skus] of seen) assert.deepEqual(skus, new Set(products.map(p => p.sku)), String(w));
    console.log("PASS", engine.name(), lang, seen.size, "widths, 95 sizes, shelf + related, worst", worst);
    await page.close();
  }
} finally { await browser.close(); }
