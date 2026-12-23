// Where does the scroll jump come from after a size tap? Logs scroll, page height and
// the scroll origin (scrollTo / scrollIntoView / focus / browser) per frame. Local only.
import { chromium } from "playwright";
const base = "http://127.0.0.1:3403";
const [width = 820, height = 1180, y0 = 520] = process.argv.slice(2).map(Number);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1024, isMobile: width < 1024 });
await ctx.addInitScript(() => {
  localStorage.setItem("jojo-usafi.locale.v1", "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1");
  window.__calls = [];
  const wrap = (obj, name) => { const orig = obj[name]; obj[name] = function (...a) { window.__calls.push({ t: Math.round(performance.now()), what: name, arg: JSON.stringify(a[0] ?? null)?.slice(0, 60), stack: new Error().stack.split("\n").slice(2, 4).join(" | ").slice(0, 160) }); return orig.apply(this, a); }; };
  wrap(window, "scrollTo"); wrap(Element.prototype, "scrollIntoView"); wrap(HTMLElement.prototype, "focus"); wrap(Element.prototype, "scrollTo");
  wrap(window, "scroll"); wrap(window, "scrollBy");
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
  Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get() { return desc.get.call(this); }, set(v) { window.__calls.push({ t: Math.round(performance.now()), what: `${this.tagName}.scrollTop=`, arg: String(v), stack: new Error().stack.split("\n").slice(2, 4).join(" | ").slice(0, 160) }); desc.set.call(this, v); } });
  for (const type of ["touchstart", "mousedown", "wheel", "keydown", "click", "pointerdown"]) window.addEventListener(type, () => window.__calls.push({ t: Math.round(performance.now()), what: "event " + type, arg: "", stack: "" }), true);
});
const page = await ctx.newPage();
await page.goto(`${base}/product/multix-multipurpose-detergent-lemon-fresh-750ml`, { waitUntil: "networkidle" });
await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y0);
await page.waitForTimeout(400);
await page.evaluate(() => {
  window.__calls.length = 0; window.__f = []; window.__t0 = performance.now();
  const tick = () => {
    const html = document.documentElement, body = document.body;
    const lock = `${getComputedStyle(html).overflowY}/${getComputedStyle(body).overflowY}/${body.style.position || "-"}/${[...html.attributes].map(a => a.name).filter(n => n.startsWith("data-")).join(",")}`;
    window.__f.push({ t: Math.round(performance.now() - window.__t0), y: Math.round(scrollY), h: html.scrollHeight, url: location.pathname.slice(-4), lock });
    if (performance.now() - window.__t0 < 1200) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
await page.locator(".pdp-chip", { hasText: "5LT" }).click();
await page.waitForTimeout(1300);
const { f, calls, t0 } = await page.evaluate(() => ({ f: window.__f, calls: window.__calls, t0: window.__t0 }));
let last = "";
for (const x of f) { const k = `${x.h}|${x.url}|${x.lock}`; if (k !== last) { console.log(`${x.t}ms y=${x.y} height=${x.h} ${x.url} lock=${x.lock}`); last = k; } }
console.log("calls:"); for (const c of calls.filter((c, i) => i < 14 || !/^scrollTo$/.test(c.what)).slice(0, 26)) console.log(`${Math.round(c.t - t0)}ms ${c.what}(${c.arg}) <- ${c.stack}`);
console.log(`(${calls.filter(c => c.what === "scrollTo").length} scrollTo calls in total)`);
await browser.close();
