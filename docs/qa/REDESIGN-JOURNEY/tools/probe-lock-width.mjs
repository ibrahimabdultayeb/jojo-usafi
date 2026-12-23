// How each page-lock style changes the width that CSS and code rules see (classic scrollbars).
// Compares: no lock · today's lock (gutter off + padding) · lock keeping the gutter reserved.
//   node docs/qa/REDESIGN-JOURNEY/tools/probe-lock-width.mjs [WxH]
import { chromium, webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
const [w, h] = (process.argv[2] ?? "1024x768").split("x").map(Number);
for (const [name, engine] of [["chromium", chromium], ["webkit", webkit]]) {
  const b = await engine.launch();
  const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: "block" });
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
    if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && !["data:", "blob:"].includes(u.protocol)) return r.abort();
    if (name === "webkit" && r.request().resourceType() === "document") {
      const res = await r.fetch(); const hd = { ...res.headers() };
      for (const k of Object.keys(hd)) if (k.toLowerCase() === "content-security-policy") hd[k] = hd[k].replace(/;?\s*upgrade-insecure-requests/, "");
      return r.fulfill({ response: res, headers: hd });
    }
    return r.continue();
  });
  await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
  const page = await ctx.newPage();
  await page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const measure = () => page.evaluate(() => {
    const root = document.documentElement;
    const at = sel => { const e = [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().width > 1); return e ? Math.round(e.getBoundingClientRect().left * 10) / 10 : null; };
    const probe = document.createElement("div"); probe.style.cssText = "position:fixed;inset:0;pointer-events:none"; document.body.append(probe);
    const fixedWidth = probe.getBoundingClientRect().width; probe.remove();
    return {
      inner: innerWidth, client: root.clientWidth, mobileRule: matchMedia("(width < 1024px)").matches,
      mediaEqualsClient: matchMedia(`(width: ${root.clientWidth}px)`).matches,
      trigger: !!document.querySelector(".nav-search-trigger") && getComputedStyle(document.querySelector(".nav-search-trigger")).display !== "none",
      logo: at("header .showroom-logo"), firstCard: at("article[data-family]"), cartButton: at('[data-qa-anchor="cart"]'), fixedOverlayWidth: fixedWidth,
    };
  });
  const out = { supportsGutter: await page.evaluate(() => CSS.supports("scrollbar-gutter: stable")), none: await measure() };
  await page.evaluate(() => { const r = document.documentElement, g = innerWidth - r.getBoundingClientRect().width, p = parseFloat(getComputedStyle(r).paddingRight); Object.assign(r.style, { overflow: "hidden", scrollbarGutter: "auto", paddingRight: g > 0 ? `${p + g}px` : r.style.paddingRight }); });
  await page.waitForTimeout(300);
  out.todaysLock = await measure();
  await page.evaluate(() => { const r = document.documentElement; Object.assign(r.style, { overflow: "", scrollbarGutter: "", paddingRight: "" }); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { Object.assign(document.documentElement.style, { overflow: "hidden" }); });
  await page.waitForTimeout(300);
  out.keepGutter = await measure();
  console.log(name, `${w}x${h}`, JSON.stringify(out, null, 1));
  await b.close();
}
