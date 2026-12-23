// Hold both showroom fonts through the first measurement, then release them.
// Run after Use-LocalSupabase.ps1 against a local production build on port 3406.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const site = "http://127.0.0.1:3406";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const csp = (await fetch(site)).headers.get("content-security-policy");
assert(csp?.includes("127.0.0.1:54321") && !/supabase\.(co|in)/.test(csp));
const widths = [...Array.from({ length: 111 }, (_, i) => 320 + i), 768, 820];
const samples = [], problems = [];

function measure(route) {
  const box = el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return [x, y, width, height];
  };
  if (route === "checkout") {
    const title = document.querySelector(".checkout-header h1");
    const range = document.createRange();
    range.selectNodeContents(title);
    return { target: box(title), text: box(range), gap: box(document.querySelector(".checkout-help"))[0] - title.getBoundingClientRect().right };
  }
  const button = document.querySelector(".nav-search-trigger");
  const logo = document.querySelector(".showroom-header .showroom-logo > span");
  const label = button.querySelector("span");
  const range = document.createRange();
  range.selectNodeContents(label);
  return { target: box(button), wordmark: box(logo)[2], prompt: label.textContent,
    space: label.clientWidth - label.scrollWidth, text: box(range), label: box(label) };
}

async function test(browser, engine, lang, route) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 2, serviceWorkers: "block",
  });
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const fonts = new Set();
  try {
    page.on("pageerror", e => problems.push(e.message));
    page.on("console", msg => {
      if (/hydrat|Minified React error|did not match/i.test(msg.text())) problems.push(msg.text().slice(0, 120));
    });
    await page.route("**/*", async intercepted => {
      const req = intercepted.request(), url = new URL(req.url());
      if (![site, db].includes(url.origin)) return intercepted.abort();
      if (url.pathname === "/api/events") return intercepted.fulfill({ status: 204 });
      if (url.pathname.endsWith(".woff2")) { fonts.add(url.pathname); await hold; }
      if (engine === "webkit" && req.resourceType() === "document") {
        const response = await intercepted.fetch({ maxRedirects: 0 });
        const headers = response.headers();
        headers["content-security-policy"] = headers["content-security-policy"].replace(/;?\s*upgrade-insecure-requests/, "");
        return intercepted.fulfill({ response, headers });
      }
      return intercepted.continue();
    });
    await page.addInitScript(lang => {
      localStorage.setItem("jojo-usafi.locale.v1", lang);
      sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
      localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP20-A09", quantity: 1 }]));
    }, lang);
    await page.goto(site + (lang === "sw" ? "/sw/" : "/") + route, { waitUntil: "domcontentloaded" });
    await page.locator(route === "checkout" ? "#fullName" : ".cart-line").first().waitFor();
    await page.waitForTimeout(250);
    const sweep = async () => {
      const values = [];
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        values.push(await page.evaluate(measure, route));
      }
      return values;
    };
    const before = await sweep();
    release();
    assert(fonts.has("/showroom/manrope.woff2"));
    if (route === "cart") assert(fonts.has("/showroom/archivo.woff2"));
    await page.evaluate(() => document.fonts.ready);
    const after = await sweep();
    for (const [i, width] of widths.entries()) {
      const a = before[i], b = after[i];
      // Check the actual start of the title too. A fixed box alone can still
      // let a centred line of text slide as the font changes.
      const travel = Math.max(Math.abs(a.text[0] - b.text[0]), ...a.target.map((v, j) => Math.abs(v - b.target[j])));
      samples.push({ engine, lang, route, width, travel, before: a, after: b });
      const tag = [engine, lang, route, width].join("/");
      if (travel > 0.1) problems.push(tag + " moved " + travel);
      for (const value of [a, b]) {
        if (route === "cart") {
          if ((value.wordmark === 0) !== (width < 360)) problems.push(tag + " wordmark");
          if (!value.prompt || value.space < 0 || value.text[2] - value.label[2] > 0.5) problems.push(tag + " clipped");
        } else if (!value.target[2] || value.gap < 0 || value.text[2] > value.target[2] + 0.5) problems.push(tag + " title overflow");
      }
    }
  } finally { release(); await page.close(); }
}

for (const [engine, type] of Object.entries({ chromium, webkit })) {
  const browser = await type.launch();
  try {
    await Promise.all(["en", "sw"].flatMap(lang => ["cart", "checkout"].map(route => test(browser, engine, lang, route))));
  } finally { await browser.close(); }
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(samples), { flag: "wx" });
console.log(samples.length, "comparisons,", problems.length, "problems", problems.slice(0, 4));
assert.equal(problems.length, 0);
