// Local only. Compare the rendered size data against the anonymous published view.
// Block saved product lookups while exercising real controls, then release them.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { cart, db, key, origin, path } from "./measure.mjs";

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const money = n => "TZS " + n.toLocaleString("en-TZ");
const urlFor = (lang, pack) => path(lang, "/product/" + pack.slug);
const products = [];
for (;;) {
  const response = await fetch(origin + "/api/shelf?mode=search&offset=" + products.length, { redirect: "error" });
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.ok(data.products.length);
  products.push(...data.products);
  if (!data.more) break;
}
const lookup = sku => products.find(p => p.sku === sku);
const family = pack => products.filter(p => pack.familyId ? p.familyId === pack.familyId : p.sku === pack.sku);
const published = await fetch(db + "/rest/v1/product_shelf?select=sku", {
  headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }, redirect: "error",
});
assert.equal(published.status, 200);
assert.deepEqual(products.map(p => p.sku).sort(), (await published.json()).map(p => p.sku).sort());
console.log("PASS public shelf matches anonymous product_shelf", products.length);

async function payload(lang, pack) {
  const url = urlFor(lang, pack);
  const get = () => fetch(url, { headers: { RSC: "1" }, redirect: "error" });
  let response = await get();
  // Next can serve the prior five-minute snapshot on the revalidating request.
  for (let n = 0; n < 10 && response.headers.get("x-nextjs-cache") === "STALE"; n++) {
    await response.text();
    await pause(100);
    response = await get();
  }
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/x-component/);
  const text = await response.text();
  const suggested = [...text.matchAll(/"defaultSku":"([^"]+)"/g)].map(m => lookup(m[1]));
  const sizes = [pack, ...suggested].flatMap(family);
  const actual = new Set([...text.matchAll(/"sku":"([^"]+)"/g)].map(m => m[1]));
  assert.deepEqual([...actual].sort(), sizes.map(s => s.sku).sort(), url);
  // Flight also mentions the SKU on links and in JSON-LD. Check the specific
  // slide or card record so an unrelated mention cannot cover a missing size.
  for (const size of sizes) {
    const own = family(pack).includes(size);
    const start = '"sku":"' + size.sku + '","' + (own ? "href" : "slug") + '":';
    const record = text.split(start)[1]?.split('"sku":')[0]?.slice(0, 1100);
    assert.ok(record, url + " missing " + size.sku);
    for (const [field, value] of Object.entries({
      price: size.price, stockQty: size.stockQty, inStock: size.inStock, image: size.image,
    })) {
      assert.ok(record.includes('"' + field + '":' + JSON.stringify(value)), url + " " + size.sku + " " + field);
    }
    assert.ok(record.includes(size.slug));
  }
  return suggested;
}

const main = lookup("EP01-A02");
const other = lookup("EP01-A06");
const suggestions = new Map();
for (const lang of ["en", "sw"]) {
  for (const pack of products) {
    const related = await payload(lang, pack);
    if (pack === main) {
      assert.ok(related.length);
      suggestions.set(lang, related);
    }
  }
  console.log("PASS exact SKU sets, gallery and card data", lang, products.length);
}

async function check(browser, lang, width, saved) {
  const touch = width < 1024;
  const engine = browser.browserType().name();
  const ctx = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : width === 768 ? 1024 : 900 },
    isMobile: touch, hasTouch: touch, serviceWorkers: "block",
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", err => errors.push(err.message));
  page.setDefaultTimeout(12000);
  const calls = [];
  let release;
  const held = new Promise(resolve => { release = resolve; });
  const lines = saved ? [...cart(19), { sku: main.sku, quantity: 3 }] : [];
  const tap = el => touch ? el.tap() : el.click();
  const row = page.locator(".pdp-add-row");
  const bar = page.locator("[data-pdp-bar]");
  const note = page.locator("[data-pdp=note]");
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const stored = async sku => (await read()).find(l => l.sku === sku)?.quantity ?? 0;
  async function verify(pack, n) {
    await page.waitForFunction(([key, sku, qty]) =>
      (JSON.parse(localStorage.getItem(key)).find(l => l.sku === sku)?.quantity ?? 0) === qty, [key, pack.sku, n]);
    assert.equal(await row.getAttribute("data-in-cart"), String(n > 0));
    assert.equal(await row.locator(".tabular-nums").textContent(), n ? String(n) : "");
    assert.equal(await row.locator("input").inputValue(), n ? "" : "1");
    const expected = n + (lang === "en" ? " In Cart" : " Kikapuni");
    if (n) assert.ok((await note.textContent()).includes(expected));
    else assert.notEqual(await note.getAttribute("data-kind"), "cart");
    assert.equal((await page.locator(".pdp-amount").textContent()).trim(), money(pack.price));
    if (width === 390) {
      await bar.waitFor({ state: "attached" });
      const price = await bar.locator(".pdp-bar-price > span").first().textContent();
      assert.equal(price, money(pack.price).replace(" ", ""));
      const badge = bar.locator('[data-kind="cart"]');
      if (n) assert.ok((await badge.textContent()).includes(expected));
      else assert.equal(await badge.count(), 0);
    }
  }
  async function showBar() {
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await page.locator('[data-pdp-bar][data-visible="true"]').waitFor();
  }
  try {
    await ctx.addInitScript(([key, lines, lang]) => {
      localStorage.setItem(key, JSON.stringify(lines));
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
      // Watch from the first paint, including the pre-hydration control.
      window.wrong = [];
      function frame() {
        const row = document.querySelector(".pdp-add-row");
        const input = row?.querySelector("input");
        if (input) {
          const value = row.querySelector(".tabular-nums").textContent;
          const note = document.querySelector(".pdp-note");
          if (input.disabled ? input.value || value : lines.length && (input.value || value !== "3" ||
              note?.dataset.kind !== "cart" || !note.textContent.includes("3"))) {
            window.wrong.push([input.value, value, note?.textContent]);
          }
        }
        if (!window.stopWatch) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, [key, lines, lang]);
    await ctx.route("**/*", async r => {
      const req = r.request();
      const url = new URL(req.url());
      if (![origin, db].includes(url.origin)) return r.abort();
      if (url.pathname === "/api/events") return r.fulfill({ status: 204 });
      if (url.pathname === "/api/shelf") {
        calls.push(url.searchParams.getAll("sku"));
        await held;
      }
      await pause(150);
      if (engine === "webkit" && req.resourceType() === "document") {
        const response = await r.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        const csp = "content-security-policy";
        if (headers[csp]) headers[csp] = headers[csp].replace(/upgrade-insecure-requests;?/g, "");
        return r.fulfill({ response, headers });
      }
      return r.continue();
    });
    await page.goto(urlFor(lang, main), { waitUntil: "domcontentloaded" });
    await row.locator(":scope > button:enabled").waitFor();
    await page.waitForTimeout(1100);
    assert.deepEqual(await page.evaluate(() => { window.stopWatch = true; return window.wrong; }), []);
    await verify(main, saved ? 3 : 0);
    const updated = saved ? 4 : 1;
    if (saved) await tap(row.locator(":scope > div > button[aria-busy=false]").first());
    else await tap(row.locator(":scope > button"));
    await verify(main, updated);

    if (width === 390) {
      await showBar();
      await verify(main, updated);
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    }
    if (touch) {
      const box = await page.locator("[data-pdp=gallery]").boundingBox();
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.25, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.75, y, { steps: 8 });
      await page.mouse.up();
    } else {
      await page.locator('.pdp-chip[href$="' + other.slug + '"]').press("Enter");
    }
    await page.waitForURL(urlFor(lang, other));
    await verify(other, 0);
    if (width === 390) {
      await showBar();
      await tap(bar.locator("button"));
    } else await tap(row.locator(":scope > button"));
    await verify(other, 1);
    assert.deepEqual(calls, saved ? [lines.map(line => line.sku)] : []);
    const response = saved && page.waitForResponse(r => r.url().startsWith(origin + "/api/shelf?mode=packs"));
    release();
    if (response) assert.equal((await response).status(), 200);
    await page.waitForTimeout(300);
    await verify(other, 1);
    const expected = [...lines.filter(line => line.sku !== main.sku),
      { sku: main.sku, quantity: updated }, { sku: other.sku, quantity: 1 }];
    assert.deepEqual(await read(), expected);
    const chip = page.locator('.pdp-chip[href$="' + main.slug + '"]');
    await tap(chip);
    await page.waitForURL(urlFor(lang, main));
    await verify(main, updated);

    const rail = page.locator(".pdp-related article[data-family]:visible");
    const laptop = page.locator(".pdp-related .product-card-title-link:visible");
    const related = suggestions.get(lang);
    assert.equal(await laptop.count(), touch ? 0 : related.length);
    assert.equal(await rail.count(), touch ? related.length : 0);
    let adds = 0;
    for (const [i, pack] of related.entries()) {
      if (!touch) {
        assert.equal(await laptop.nth(i).evaluate(a => a.href), urlFor(lang, pack));
        continue;
      }
      const card = rail.nth(i);
      assert.equal(await card.getAttribute("data-sku"), pack.sku);
      for (const size of family(pack)) {
        if (family(pack).length > 1) {
          await tap(card.locator("button[aria-pressed]").filter({ hasText: size.packSize }).first());
        }
        assert.equal(await card.getAttribute("data-sku"), size.sku);
        assert.equal(await card.locator("a").first().evaluate(a => a.href), urlFor(lang, size));
        assert.equal(await card.locator('[data-size="regular"]').textContent(), money(size.price));
        const buy = card.locator("[data-open] > button");
        assert.equal(await buy.isEnabled(), size.inStock && size.stockQty > 0);
        const photo = card.locator("img");
        await photo.scrollIntoViewIfNeeded();
        await photo.evaluate(img => img.decode());
        assert.ok(decodeURIComponent(await photo.getAttribute("src")).includes(size.image.src));
        if (await buy.isEnabled()) {
          const old = await stored(size.sku);
          await tap(buy);
          await page.waitForFunction(([key, sku, qty]) => JSON.parse(localStorage.getItem(key))
            .some(item => item.sku === sku && item.quantity === qty), [key, size.sku, old + 1]);
          adds++;
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log("PASS", engine, lang, width, lines.length, "saved lines,", adds, "related Adds");
  } finally {
    release();
    await ctx.close();
  }
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const width of [390, 768, 1440]) for (const lang of ["en", "sw"]) for (const saved of [true, false]) {
      const label = [engine.name(), width, lang, saved ? 20 : 0].join("-");
      if (process.argv[2] && !label.includes(process.argv[2])) continue;
      try { await check(browser, lang, width, saved); }
      catch (err) { console.error("FAIL", label, err); process.exitCode = 1; }
    }
  } finally { await browser.close(); }
}
