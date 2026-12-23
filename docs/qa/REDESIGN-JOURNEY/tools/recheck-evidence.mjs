// Pictures and measurements for the earlier findings 1–5 on the combined version, at the exact
// size, language and browser where each was seen, plus the WebKit page-2 title check.
// Local only: http://127.0.0.1:3403 and the local Supabase; every other host is blocked.
//   node docs/qa/REDESIGN-JOURNEY/tools/recheck-evidence.mjs
import { chromium, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
const BASE = "http://127.0.0.1:3403";
const OUT = "docs/qa/REDESIGN-JOURNEY/evidence-combined";
mkdirSync(OUT, { recursive: true });
const engines = { chromium: await chromium.launch(), webkit: await webkit.launch() };
const results = {};

async function open(engine, [w, h], lang, cart) {
  const ctx = await engines[engine].newContext({ viewport: { width: w, height: h }, hasTouch: w < 1024, isMobile: w < 1024, serviceWorkers: "block" });
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
    if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
    if (engine === "webkit" && r.request().resourceType() === "document") {
      const res = await r.fetch(); const hd = { ...res.headers() };
      for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
      return r.fulfill({ response: res, headers: hd });
    }
    return r.continue();
  });
  await ctx.addInitScript(({ lang, cart }) => {
    if (sessionStorage.getItem("qa")) return; sessionStorage.setItem("qa", "1");
    localStorage.setItem("jojo-usafi.locale.v1", lang); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
    if (cart) localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify(cart));
  }, { lang, cart });
  const page = await ctx.newPage();
  const go = async p => { await page.goto(BASE + (lang === "sw" ? "/sw" : "") + p, { waitUntil: "networkidle" }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700); };
  return { ctx, page, go };
}
const cut = page => page.evaluate(() => [...document.querySelectorAll("body *")].filter(el => {
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  if (r.width < 2 || r.bottom < 0 || r.top > innerHeight || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return false;
  return (cs.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) || (["hidden", "clip"].includes(cs.overflowX) && el.scrollWidth > el.clientWidth + 1);
}).map(el => el.textContent.trim().slice(0, 40)));

// Laptop: open a card's size list with the mouse, press Escape (WebKit and Chromium).
if (process.argv.includes("--escape")) {
  for (const engine of ["webkit", "chromium"]) {
    const { ctx, page, go } = await open(engine, [1440, 900], "en");
    await go("/shop");
    const labels = () => page.evaluate(() => [...document.querySelectorAll("article[data-family] [role=combobox] .glide-select__label")].filter(l => l.getBoundingClientRect().width > 1).map(l => {
      const cs = getComputedStyle(l), c = document.createElement("span");
      Object.assign(c.style, { position: "absolute", visibility: "hidden", whiteSpace: "nowrap", font: cs.font, letterSpacing: cs.letterSpacing });
      c.textContent = l.textContent; document.body.append(c); const natural = c.getBoundingClientRect().width; c.remove();
      return `${l.textContent} ${natural.toFixed(1)}/${l.getBoundingClientRect().width.toFixed(1)}px font ${cs.fontSize} ${cs.fontFamily.split(",")[0]}`;
    }));
    results[`labels before ${engine}`] = await labels();
    await page.screenshot({ path: `${OUT}/size-button-before-1440x900-en-${engine}.jpg`, type: "jpeg", quality: 75, clip: { x: 340, y: 580, width: 520, height: 300 } });
    const picker = page.locator("article[data-family] [role=combobox]").filter({ visible: true }).first();
    await picker.click();
    await page.locator("[role=listbox]").filter({ visible: true }).first().waitFor();
    await page.waitForTimeout(500);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);
    results[`escape ${engine} 1440x900 en`] = await page.evaluate(() => ({ listOpen: [...document.querySelectorAll("[role=listbox]")].some(l => l.getBoundingClientRect().height > 1), focus: `${document.activeElement?.tagName} ${document.activeElement?.getAttribute("role") ?? ""}` }));
    await page.screenshot({ path: `${OUT}/escape-size-list-1440x900-en-${engine}.jpg`, type: "jpeg", quality: 75 });
    results[`labels after ${engine}`] = await labels();
    await ctx.close();
  }
  writeFileSync(`${OUT}/escape.json`, JSON.stringify(results, null, 1));
  console.log(JSON.stringify(results, null, 1));
  for (const b of Object.values(engines)) await b.close();
  process.exit(0);
}

// 1. Search result names at 320 (Kiswahili, Chromium) and 390 (English, WebKit).
for (const [engine, size, lang] of [["chromium", [320, 568], "sw"], ["webkit", [390, 844], "en"]]) {
  const { ctx, page, go } = await open(engine, size, lang);
  await go("/");
  await page.locator('[data-qa-anchor="search-toggle"]').filter({ visible: true }).first().tap();
  await page.locator("form[data-open] input").first().fill("chap chap");
  await page.waitForTimeout(1500);
  const names = await page.locator(".quick-product strong").allInnerTexts();
  results[`1 search names ${engine} ${size.join("x")} ${lang}`] = { names, cut: await cut(page) };
  await page.screenshot({ path: `${OUT}/1-search-names-${size.join("x")}-${lang}-${engine}.jpg`, type: "jpeg", quality: 75 });
  await ctx.close();
}

// 2 and 4. Header search on a tablet: field and clear button sizes with a query; no old query on later pages.
for (const [engine, size, lang] of [["chromium", [768, 1024], "en"], ["webkit", [844, 390], "sw"]]) {
  const { ctx, page, go } = await open(engine, size, lang, [{ sku: "EP01-A02", quantity: 1 }]);
  await go("/shop?q=chap%20chap");
  const sizes = await page.evaluate(() => {
    const box = el => el && (r => ({ w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }))(el.getBoundingClientRect());
    const input = [...document.querySelectorAll("header input[type=search]")].find(i => i.getBoundingClientRect().width > 1);
    const clear = [...document.querySelectorAll("header button, header a")].find(b => /clear|futa/i.test(b.getAttribute("aria-label") ?? "") && b.getBoundingClientRect().width > 1);
    const trigger = [...document.querySelectorAll("header .nav-search-trigger")].find(b => b.getBoundingClientRect().width > 1);
    return { input: box(input), inputValue: input?.value, clear: box(clear), trigger: box(trigger), triggerText: trigger?.textContent.trim() };
  });
  await page.screenshot({ path: `${OUT}/2-header-search-${size.join("x")}-${lang}-${engine}.jpg`, type: "jpeg", quality: 75 });
  for (const p of ["/cart", "/checkout"]) {
    await go(p);
    const left = await page.evaluate(() => [...document.querySelectorAll("header input[type=search], header .nav-search-trigger")].filter(e => e.getBoundingClientRect().width > 1).map(e => e.value ?? e.textContent.trim()));
    sizes[`header on ${p}`] = left;
    await page.screenshot({ path: `${OUT}/4-header-on-${p.slice(1)}-${size.join("x")}-${lang}-${engine}.jpg`, type: "jpeg", quality: 75 });
  }
  results[`2+4 header search ${engine} ${size.join("x")} ${lang}`] = sizes;
  await ctx.close();
}

// 3. Checkout's finished-step summary at 320, Kiswahili, both browsers.
for (const engine of ["chromium", "webkit"]) {
  const { ctx, page, go } = await open(engine, [320, 568], "sw", [{ sku: "EP01-A02", quantity: 1 }]);
  await go("/checkout");
  await page.fill("#fullName", "Journey Shopper"); await page.fill("#phone", "0712000000");
  await page.locator("[data-checkout-bar] button").filter({ visible: true }).first().tap(); await page.waitForTimeout(700);
  if (!(await page.locator("#zoneSlug-options [role=option]").filter({ visible: true }).count())) await page.locator("#zoneSlug").tap();
  await page.locator("#zoneSlug-options [role=option]").filter({ visible: true }).first().tap();
  await page.fill("#address", "Journey test street"); await page.locator("#address").blur(); await page.waitForTimeout(400);
  await page.locator("[data-checkout-bar] button").filter({ visible: true }).first().tap(); await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  results[`3 checkout summary ${engine} 320x568 sw`] = { cut: await cut(page) };
  await page.screenshot({ path: `${OUT}/3-checkout-summary-320x568-sw-${engine}.jpg`, type: "jpeg", quality: 75 });
  await ctx.close();
}

// 5. Header placeholder at 360, English, both browsers.
for (const engine of ["chromium", "webkit"]) {
  const { ctx, page, go } = await open(engine, [360, 800], "en");
  await go("/");
  const fit = await page.evaluate(() => {
    const t = [...document.querySelectorAll("header .nav-search-trigger span")].find(s => s.getBoundingClientRect().width > 1);
    return t ? { text: t.textContent, scroll: t.scrollWidth, client: t.clientWidth } : null;
  });
  results[`5 placeholder ${engine} 360x800 en`] = fit;
  await page.screenshot({ path: `${OUT}/5-header-placeholder-360x800-en-${engine}.jpg`, type: "jpeg", quality: 75, clip: { x: 0, y: 0, width: 360, height: 120 } });
  await ctx.close();
}

// The page title on Shop page 2 in WebKit (390, Kiswahili): pictures 0.8s and 3s after Next.
{
  const { ctx, page, go } = await open("webkit", [390, 844], "sw");
  await go("/shop");
  await page.locator('section nav [rel="next"]').filter({ visible: true }).first().tap();
  await page.waitForFunction(() => /page=2/.test(location.search));
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/shop-page-2-title-0.8s-390x844-sw-webkit.jpg`, type: "jpeg", quality: 75 });
  await page.waitForTimeout(2200);
  results["page 2 title webkit 390x844 sw"] = await page.evaluate(() => {
    const h1 = document.querySelector(".shop-title h1"), header = document.querySelector("header.showroom-header");
    const r = h1.getBoundingClientRect(), hr = header.getBoundingClientRect(), hb = getComputedStyle(header).backgroundColor;
    const top = document.elementFromPoint(r.left + 10, Math.max(r.top + 4, 1));
    return { titleTop: r.top, titleBottom: r.bottom, headerBottom: hr.bottom, headerBackground: hb, topElementAtTitle: top?.className?.toString().slice(0, 60), scrollY };
  });
  await page.screenshot({ path: `${OUT}/shop-page-2-title-3s-390x844-sw-webkit.jpg`, type: "jpeg", quality: 75 });
  await ctx.close();
}

writeFileSync(`${OUT}/recheck.json`, JSON.stringify(results, null, 1));
console.log(JSON.stringify(results, null, 1));
for (const b of Object.values(engines)) await b.close();
