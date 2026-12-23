// Scratch: where does the page end up after closing the menu, and which step moves it?
import { chromium, webkit } from "playwright";
const BASE = "http://127.0.0.1:3403";
const [name, size] = [process.argv[2] ?? "chromium", (process.argv[3] ?? "820x1180").split("x").map(Number)];
const b = await { chromium, webkit }[name].launch();
for (const keys of [false, true]) {
  const touch = size[0] < 1024;
  const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, serviceWorkers: "block" });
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
  await ctx.addInitScript(() => {
    window.__calls = [];
    const where = () => (new Error().stack ?? "").split("\n").slice(2, 5).map(l => l.trim().replace(/https?:\/\/[^/]+/g, "")).join(" < ").slice(0, 220);
    for (const m of ["scrollTo", "scrollBy"]) { const o = window[m].bind(window); window[m] = (...a) => { window.__calls.push(`${Math.round(performance.now())} window.${m}(${JSON.stringify(a[0])?.slice(0, 60)}) ${where()}`); return o(...a); }; }
    const sv = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = function (...a) { window.__calls.push(`${Math.round(performance.now())} scrollIntoView ${this.tagName}.${(this.className?.toString() ?? "").split(" ")[0]} ${where()}`); return sv.apply(this, a); };
    const fo = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function (o) { if (!o?.preventScroll) window.__calls.push(`${Math.round(performance.now())} focus ${this.tagName}.${(this.className?.toString() ?? "").split(" ")[0]} (scrolls) ${where()}`); return fo.call(this, o); };
  });
  const page = await ctx.newPage();
  await page.goto(BASE + "/shop", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.evaluate(() => { window.__log = []; addEventListener("scroll", () => window.__log.push(`${Math.round(performance.now())} y=${Math.round(scrollY)} active=${document.activeElement?.tagName}.${(document.activeElement?.className?.toString() ?? "").split(" ")[0]}`), { passive: true }); });
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" })); await page.waitForTimeout(700);
  const y = () => page.evaluate(() => Math.round(scrollY));
  const steps = [`start ${await y()}`];
  const menu = page.locator('[data-qa-anchor="menu"]').filter({ visible: true }).first();
  if (!(await menu.count())) { await page.evaluate(() => window.scrollBy({ top: -60, behavior: "instant" })); await page.waitForTimeout(600); steps.push(`header back ${await y()}`); }
  if (touch) await menu.tap(); else await menu.click();
  await page.waitForTimeout(900); steps.push(`open ${await y()}`);
  if (keys) { await page.keyboard.press("PageDown"); await page.waitForTimeout(300); steps.push(`PageDown ${await y()}`); }
  await page.keyboard.press("Escape"); await page.waitForTimeout(900); steps.push(`closed ${await y()}`);
  console.log(name, size.join("x"), keys ? "with PageDown" : "plain", "→", steps.join(" · "));
  console.log("   scroll events:", (await page.evaluate(() => window.__log.slice(-6))).join(" | "));
  console.log("   calls:\n     " + (await page.evaluate(() => window.__calls.slice(-8))).join("\n     "));
  await ctx.close();
}
await b.close();
