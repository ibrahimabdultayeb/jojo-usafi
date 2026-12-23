// Scratch probe: do taps on links navigate in WebKit (phone) on the combined build?
import { webkit, chromium } from "playwright";
const BASE = "http://127.0.0.1:3403";
const engine = process.argv[2] === "chromium" ? chromium : webkit;
const b = await engine.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block" });
await ctx.route("**/*", async r => {
  const u = new URL(r.request().url());
  if (u.pathname === "/api/events") return r.fulfill({ status: 204, body: "" });
  if (!["127.0.0.1:3403", "127.0.0.1:54321"].includes(u.host) && u.protocol !== "data:") return r.abort();
  if (r.request().resourceType() === "document" && process.argv[2] !== "chromium") {
    const res = await r.fetch(); const h = { ...res.headers() };
    for (const k of Object.keys(h)) if (k.toLowerCase() === "content-security-policy") h[k] = h[k].replace(/;?\s*upgrade-insecure-requests/, "");
    return r.fulfill({ response: res, headers: h });
  }
  return r.continue();
});
await ctx.addInitScript(() => {
  if (sessionStorage.getItem("p")) return; sessionStorage.setItem("p", "1");
  localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
  localStorage.setItem("jojo-usafi.cart.v1", JSON.stringify([{ sku: "EP01-A02", quantity: 1 }]));
});
await ctx.addInitScript(() => {
  for (const type of ["pointerdown", "touchend", "click"]) window.addEventListener(type, e => {
    const a = e.target.closest?.("a");
    console.log(`event ${type} on ${e.target.tagName}${a ? " in a[href=" + a.getAttribute("href") + "]" : ""} prevented=${e.defaultPrevented} trusted=${e.isTrusted}`);
  });
  window.addEventListener("beforeunload", () => console.log("event beforeunload"));
  const t0 = performance.now();
  for (const m of ["pushState", "replaceState"]) {
    const orig = history[m].bind(history);
    history[m] = (...args) => { console.log(`event history.${m} ${String(args[2] ?? "")} at ${Math.round(performance.now() - t0)}ms ${(new Error().stack ?? "").split("\n").slice(1, 4).join(" < ").replace(/https?:\/\/[^/]+/g, "").slice(0, 200)}`); return orig(...args); };
  }
  window.addEventListener("click", () => console.log(`event click-time ${Math.round(performance.now() - t0)}ms`), true);
});
const page = await ctx.newPage();
page.on("framenavigated", f => { if (f === page.mainFrame()) console.log("  navigated", f.url().replace(BASE, "")); });
page.on("console", m => { if (m.text().startsWith("event ") || ((m.type() === "error" || m.type() === "warning") && !/Button failed to load/.test(m.text()))) console.log("  console", m.type(), m.text().slice(0, 160)); });
page.on("pageerror", e => console.log("  pageerror", e.message.slice(0, 160)));
page.on("request", r => { if (r.resourceType() === "document" || /_rsc=/.test(r.url())) console.log("  request", r.resourceType(), r.url().replace(BASE, "").slice(0, 90)); });
page.on("requestfailed", r => { if (r.resourceType() === "document" || /_rsc=/.test(r.url())) console.log("  request failed", r.url().replace(BASE, "").slice(0, 90), r.failure()?.errorText); });
const how = process.argv[3] ?? "tap";
const tryTap = async (label, from, selector) => {
  await page.goto(BASE + from, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const l = page.locator(selector).filter({ visible: true }).first();
  console.log(label, "count", await page.locator(selector).filter({ visible: true }).count(), "href", await l.getAttribute("href").catch(() => "-"));
  await l.scrollIntoViewIfNeeded();
  const t0 = Date.now();
  const act = how === "click" ? l.click({ timeout: 8000 }) : how === "enter" ? l.focus().then(() => page.keyboard.press("Enter")) : l.tap({ timeout: 8000 });
  await act.catch(e => console.log("  tap error", e.message.split("\n").slice(0, 6).join(" | ")));
  await page.waitForTimeout(3500);
  console.log("  after", Date.now() - t0, "ms at", page.url().replace(BASE, ""));
};
const delay = Number(process.argv[4] ?? 1000);
if (process.argv[5] === "repeat") {
  // Quiet mode: how often does a tap navigate, after `delay` ms of a loaded page?
  page.removeAllListeners("console"); page.removeAllListeners("request"); page.removeAllListeners("framenavigated");
  // Keep this attempt's events; print them only when the tap goes nowhere.
  let log = [];
  page.on("console", m => { if (!/Button failed to load/.test(m.text())) log.push("console " + m.text().slice(0, 220)); });
  page.on("request", r => { if (r.resourceType() === "document" || /_rsc=/.test(r.url())) log.push(`request ${r.resourceType()} ${r.url().replace(BASE, "").slice(0, 80)}`); });
  page.on("requestfailed", r => { if (r.resourceType() === "document" || /_rsc=/.test(r.url())) log.push(`failed ${r.url().replace(BASE, "").slice(0, 80)} ${r.failure()?.errorText}`); });
  page.on("response", r => { if (/_rsc=/.test(r.url())) log.push(`response ${r.status()} ${r.url().replace(BASE, "").slice(0, 80)}`); });
  await ctx.addInitScript(() => {
    window.addEventListener("click", e => {
      const a = e.target.closest?.("a");
      setTimeout(() => console.log(`after click: target connected=${e.target.isConnected} anchor connected=${a?.isConnected} prevented=${e.defaultPrevented} same node now=${a ? document.querySelector(`a[href="${a.getAttribute("href")}"]`) === a : "-"}`), 0);
    }, true);
  });
  const tally = {};
  for (let i = 0; i < 6; i++) for (const [label, from, sel, want] of [["tile", "/", "[data-category-tile]", /\/shop/], ["checkout", "/cart", '[data-checkout-bar] a, main a[href$="/checkout"]', /\/checkout/]]) {
    await page.goto(BASE + from, { waitUntil: "networkidle" });
    await page.waitForTimeout(delay);
    log = [];
    const l = page.locator(sel).filter({ visible: true }).first();
    await l.scrollIntoViewIfNeeded();
    await (how === "click" ? l.click() : how === "enter" ? l.focus().then(() => page.keyboard.press("Enter")) : l.tap()).catch(() => {});
    const t0 = Date.now();
    while (!want.test(new URL(page.url()).pathname) && Date.now() - t0 < 20000) await page.waitForTimeout(250);
    const ms = Date.now() - t0;
    tally[label] = (tally[label] ?? "") + (want.test(new URL(page.url()).pathname) ? ` ${(ms / 1000).toFixed(1)}s` : " never");
    if (!want.test(new URL(page.url()).pathname)) console.log(`DEAD TAP ${label} #${i + 1}:\n  ` + log.filter(l => !/pointerdown|touchend|click-time/.test(l)).join("\n  "));
  }
  console.log(`${process.argv[2] ?? "webkit"} ${how} after ${delay}ms:`, JSON.stringify(tally));
} else {
  await tryTap("home tile", "/", "[data-category-tile]");
  await tryTap("cart → checkout", "/cart", '[data-checkout-bar] a, main a[href$="/checkout"]');
  await tryTap("shop per row", "/shop", "[role=group] [data-band] button[aria-pressed=false]");
}
await b.close();
