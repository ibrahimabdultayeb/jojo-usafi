import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";

const site = "http://127.0.0.1:3406";
const db = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
assert.equal(db, "http://127.0.0.1:54321", "Run Use-LocalSupabase.ps1 first");
assert(key);
const csp = (await fetch(site, { redirect: "manual" })).headers.get("content-security-policy");
assert(csp?.includes("127.0.0.1:54321") && !/supabase\.(?:co|in)/i.test(csp));
const sizes = { 320: 568, 360: 800, 390: 844, 430: 932, 768: 1024, 820: 1180, 1024: 768, 1440: 900 };

async function open(browser, engine, width, lang, sku, reduce = false) {
  const touch = width < 1024;
  const ctx = await browser.newContext({
    viewport: { width, height: sizes[width] }, hasTouch: touch, isMobile: touch,
    reducedMotion: reduce ? "reduce" : "no-preference", serviceWorkers: "block",
  });
  await ctx.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (![site, db].includes(url.origin)) return route.abort();
    if (url.pathname === "/api/events") return route.fulfill({ status: 204 });
    // Same exemption for loopback HTTP as the journey test.
    if (engine === "webkit" && route.request().resourceType() === "document") {
      const response = await route.fetch({ maxRedirects: 0 });
      const headers = response.headers();
      headers["content-security-policy"] = headers["content-security-policy"]?.replace(/;?\s*upgrade-insecure-requests/, "") ?? "";
      return route.fulfill({ response, headers });
    }
    return route.continue();
  });
  await ctx.addInitScript(({ lang, sku }) => {
    if (sessionStorage.getItem("qa.started")) return;
    sessionStorage.setItem("qa.started", "1");
    localStorage.setItem("jojo-usafi.locale.v1", lang);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku, quantity: 1 }]));
  }, { lang, sku });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const get = sel => page.locator(sel).filter({ visible: true }).first();
  const press = async sel => touch ? get(sel).tap() : get(sel).click();
  const action = () => press("[data-checkout-bar] button, #checkout-form button[type=submit]");
  const go = async () => {
    await page.goto(site + (lang === "sw" ? "/sw" : "") + "/checkout", { waitUntil: "domcontentloaded" });
    await get("#fullName").waitFor();
    await page.waitForFunction(() => sessionStorage.getItem("jojo-usafi.checkout-draft.v1"));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState("networkidle");
  };
  return { ctx, page, get, press, action, go };
}

// From this worktree's local build on 3406, after Use-LocalSupabase.ps1.
// Read-only by default. --orders places one local order per case after reconnecting.
const place = process.argv.includes("--orders");
const runId = Date.now().toString(36);
const phone = "0712000000";
const sku = "EP01-A02";
async function localRows(path) {
  const response = await fetch(db + "/rest/v1/" + path, {
    headers: { apikey: key, Authorization: "Bearer " + key }, redirect: "error",
  });
  assert(response.ok, "Cannot check local fixtures or orders: " + response.status);
  return response.json();
}
const [stock] = await localRows("product_shelf?select=available&sku=eq." + sku);
assert(stock?.available >= (place ? 32 : 1), "Insufficient local stock");

async function run(engine, width, lang) {
  const tag = [engine, width, lang].join("-");
  const name = "Local QA " + runId + " " + tag;
  const orders = () => localRows("orders?select=order_number&customer_name=eq." + encodeURIComponent(name));
  const { ctx, page, get, press, action, go } = await open(browsers[engine], engine, width, lang, sku, width === 430);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text().slice(0, 140)); });
  const step = n => get('[data-checkout-step="' + n + '"]').waitFor();
  const fill = (id, text) => page.fill("#" + id, text);
  const checkSummary = async values => {
    const result = await page.evaluate(() => {
      const rows = [...document.querySelectorAll(".checkout-done")];
      const texts = rows.flatMap(row => [...row.querySelectorAll("p")]);
      return {
        rows: rows.length,
        values: texts.map(p => p.innerText),
        cut: texts.some(p => p.scrollWidth > p.clientWidth || p.scrollHeight > p.clientHeight ||
          getComputedStyle(p).textOverflow === "ellipsis"),
        aligned: rows.every(row => {
          const b = row.querySelector("button").getBoundingClientRect();
          const edit = row.querySelector(".shop-btn").getBoundingClientRect();
          const t = row.querySelector(".purchase-check").getBoundingClientRect();
          return b.width >= 44 && b.height >= 44 && edit.width >= 44 && edit.height >= 44 &&
            Math.abs(edit.y + edit.height / 2 - t.y - t.height / 2) <= 0.5;
        }),
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    assert.equal(result.rows, 2);
    assert.deepEqual(result.values.slice(0, 2), values.slice(0, 2));
    assert.deepEqual(result.values.slice(3, 5), values.slice(2));
    assert(result.aligned && !result.overflow && !result.cut, "Summary alignment or clipping");
  };
  try {
    await go();
    const stepped = await get("[data-checkout-bar] button").isVisible();
    assert.equal(stepped, await page.evaluate(() => matchMedia("(width < 1024px)").matches));
    assert((await get('label[for="fullName"]').innerText()).includes(lang === "sw" ? "Jina Kamili" : "Full Name"));
    if (!stepped) {
      for (const id of ["#phone", "#zoneSlug", "#address", ".checkout-payment"]) await get(id).waitFor();
      assert.equal(await page.locator(".checkout-done:visible").count(), 0);
    }
    await page.evaluate(() => {
      window.shifts = [];
      if (PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
        new PerformanceObserver(list => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.shifts.push(e.value);
        }).observe({ type: "layout-shift" });
      }
    });
    await fill("fullName", "Journey Shopper");
    await fill("phone", "0712");
    const emailY = () => get("#email").evaluate(el => el.getBoundingClientRect().top + scrollY);
    const before = await emailY();
    await action();
    await get('#phone[aria-invalid="true"][aria-describedby="phone-error"]').waitFor();
    await get("#phone-error[role=alert]").waitFor();
    // Correct outside the recent-input exemption used by layout-shift entries.
    await page.waitForTimeout(650);
    const invalid = await emailY();
    await fill("phone", phone);
    await page.locator("#phone-error").waitFor({ state: "detached" });
    const corrected = await emailY();
    await page.waitForTimeout(150);
    const shift = await page.evaluate(() => window.shifts.reduce((a, b) => a + b, 0));
    if (stepped) {
      if (engine === "chromium") assert.equal(shift, 0);
      assert.equal(before, invalid);
      assert.equal(corrected, invalid);
    }
    const menu = "#zoneSlug-options";
    if (stepped) await action();
    else await get("#zoneSlug").press("Enter");
    await get(menu).waitFor();
    await page.waitForTimeout(550);
    const picker = get("#zoneSlug");
    if (width === 820 || !stepped) {
      await picker.press("End");
      const last = await page.locator(menu + " [role=option]").last().getAttribute("id");
      assert.equal(await picker.getAttribute("aria-activedescendant"), last);
      await picker.press("Escape");
      await page.locator(menu).waitFor({ state: "detached" });
      await picker.press("ArrowDown");
      await get(menu).waitFor();
    }
    if (stepped) await press(menu + " [role=option]");
    else { await picker.press("Home"); await picker.press("Enter"); }
    await page.locator(menu).waitFor({ state: "detached" });
    const address = "Journey test street";
    const note = "Leave at the blue gate";
    await fill("address", address);
    await fill("instructions", note);
    await get("#instructions").blur();
    await page.waitForFunction(() => !document.querySelector("#zoneSlug").disabled);
    const zone = await page.inputValue("select[name=zoneSlug]");
    assert(zone);
    // Back from payment, edit delivery, then return directly to contact.
    if (stepped) {
      await action();
      await step(3);
      await checkSummary(["Journey Shopper", phone, address, note]);
      await page.goBack();
      await step(2);
      assert.equal(await page.inputValue("#address"), address);
      const word = "J".repeat(120);
      await fill("address", word + "\n" + address);
      await fill("instructions", word);
      await action();
      await step(3);
      // The tick and Edit share a single 44px-tall interactive heading.
      await page.waitForTimeout(850); // Wait for the step's smooth scroll before using screen coordinates.
      const tick = get("#step-1 .purchase-check");
      await tick.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      const target = await tick.evaluate(el => {
        const box = el.parentElement.getBoundingClientRect();
        const button = el.closest("button");
        const y = box.top + box.height / 2;
        for (const dy of [-21, 0, 21]) for (const dx of [1, 22, 43]) {
          if (document.elementFromPoint(box.left + dx, y + dy)?.closest("button") !== button) return null;
        }
        return { x: box.left + 16, y };
      });
      assert(target, "Tick must share Edit's target");
      if (width < 1024) await page.touchscreen.tap(target.x, target.y);
      else await page.mouse.click(target.x, target.y);
      await step(1);
      await fill("fullName", word);
      await action();
      await step(2);
      await action();
      await step(3);
      await checkSummary([word, phone, word + "\n" + address, word]);
      await press("#step-2 .checkout-done .shop-btn");
      await step(2);
      await fill("address", address);
      await fill("instructions", note);
      await press(".checkout-header > button");
      await step(1);
    }
    await fill("fullName", name);
    if (stepped) {
      await action();
      await step(2);
      await action();
      await step(3);
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(n => document.querySelector("#fullName")?.value === n, name);
    for (const [id, value] of Object.entries({ phone, address, instructions: note })) assert.equal(await page.inputValue("#" + id), value);
    assert.equal(await page.inputValue("select[name=zoneSlug]"), zone);
    if (stepped) {
      await step(3);
      await checkSummary([name, phone, address, note]);
    }
    await get("[data-checkout-bar] button:enabled,#checkout-form button[type=submit]:enabled").waitFor();
    assert.deepEqual(errors, []);
    let receipt;
    if (place) {
      assert.deepEqual(await orders(), []);
      await ctx.setOffline(true);
      await page.waitForFunction(() => !navigator.onLine);
      await action();
      await get('[data-qa-anchor="checkout-recovery"]').waitFor();
      assert.deepEqual(await orders(), []);
      await ctx.setOffline(false);
      const number = get('[data-qa-anchor="order-number"]');
      await number.waitFor({ timeout: 25000 });
      receipt = (await number.innerText()).trim();
      await page.waitForTimeout(650);
      assert.deepEqual(await orders(), [{ order_number: receipt }]);
      assert.deepEqual(errors, []);
    }
    console.log(tag, JSON.stringify({ stepped, shift: engine === "chromium" ? shift : null, delta: invalid - corrected, receipt }));
  } finally { await ctx.close(); }
}
const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
const jobs = [];
const only = process.argv.find(a => a.startsWith("--only="))?.slice(7).split(",");
for (const engine of Object.keys(browsers)) for (const width of Object.keys(sizes).map(Number)) for (const lang of ["en", "sw"]) {
  if (only && !only.includes([engine, width, lang].join("-"))) continue;
  jobs.push([engine, width, lang]);
}
async function worker() {
  while (jobs.length) {
    const args = jobs.shift();
    try { await run(...args); }
    catch (e) { console.error(args.join("-"), e.message.slice(0, 480), e.stack.split("\n").find(s => s.includes(".mjs:"))); process.exitCode = 1; }
  }
}
try { assert(jobs.length > 0); await Promise.all(Array.from({ length: 4 }, worker)); }
finally { await Promise.all(Object.values(browsers).map(b => b.close())); }
