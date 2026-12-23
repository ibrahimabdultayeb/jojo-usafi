// The product page inside the new navigation: photo under the header, one bottom bar at a time
// (sampled every frame), the Add bar handover, zoom and Back, language switch from the menu.
// Local server only (127.0.0.1:3403). Analytics posts are answered locally.
import { chromium } from "playwright";

const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const SLUG = "multix-multipurpose-detergent-lemon-fresh-5lt";
const results = [];
const ok = (name, pass, detail = "") => { results.push(pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  - " + detail : ""}`); };
const browser = await chromium.launch();
async function open(path, { width = 390, height = 844, reduce = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, reducedMotion: reduce ? "reduce" : "no-preference" });
  await ctx.addInitScript(() => { localStorage.setItem("jojo-usafi.locale.v1", location.pathname.startsWith("/sw") ? "sw" : "en"); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); });
  await ctx.route("**/api/events", route => route.fulfill({ status: 204, body: "" }));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
  return { ctx, page, errors };
}
const geometry = page => page.evaluate(() => {
  const header = document.querySelector("header");
  const h = header?.getBoundingClientRect();
  const back = document.querySelector(".pdp-back")?.getBoundingClientRect();
  const frame = document.querySelector("[data-pdp=frame]").getBoundingClientRect();
  const shown = h && getComputedStyle(header).visibility !== "hidden" && h.bottom > 0;
  return { headerBottom: shown ? Math.round(h.bottom) : 0, backTop: back ? Math.round(back.top) : null, frameTop: Math.round(frame.top), frameBottom: Math.round(frame.bottom) };
});
const onScreen = () => {
  const dock = document.querySelector('[data-qa="mobile-dock"]'), bar = document.querySelector("[data-pdp-bar]");
  const visible = el => { if (!el) return false; const cs = getComputedStyle(el), r = el.getBoundingClientRect(); return cs.display !== "none" && cs.visibility !== "hidden" && r.height > 0 && r.top < innerHeight - 0.5; };
  return { dock: visible(dock), bar: visible(bar) };
};

try {
  // 1. The photo starts under the header, at load and after scrolling down and back up.
  for (const [width, height] of [[390, 844], [320, 568], [820, 1180], [844, 390]]) {
    const { ctx, page } = await open(`/product/${SLUG}`, { width, height });
    const g0 = await geometry(page);
    await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
    await page.waitForTimeout(400);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(600);
    const g1 = await geometry(page);
    const good = g => g.headerBottom <= (g.backTop ?? g.frameTop) && g.headerBottom <= g.frameTop && g.frameBottom <= height + 1 + (height > 600 ? 0 : 400);
    ok(`${width}x${height}: photo under the header (load, and after a scroll round trip)`, good(g0) && good(g1) && g0.frameTop === g1.frameTop, JSON.stringify(g1));
    await ctx.close();
  }

  // 2. One bottom bar at a time, every frame, while the Add bar comes and goes.
  {
    const { ctx, page, errors } = await open(`/product/${SLUG}`);
    await page.evaluate(src => {
      const f = new Function(`return (${src})()`);
      window.__bars = [];
      const tick = () => { window.__bars.push(f()); if (window.__bars.length < 400) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, onScreen.toString());
    const start = await page.evaluate(onScreen);
    await page.evaluate(() => { const r = document.querySelector(".pdp-add-row").getBoundingClientRect(); window.scrollTo({ top: scrollY + r.bottom + 80, behavior: "instant" }); });
    await page.waitForTimeout(700);
    const down = await page.evaluate(onScreen);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(700);
    const up = await page.evaluate(onScreen);
    const frames = await page.evaluate(() => window.__bars);
    const both = frames.filter(f => f.dock && f.bar).length;
    ok("at the top: the dock only", start.dock && !start.bar, JSON.stringify(start));
    ok("after Add has scrolled away: the Add bar only", down.bar && !down.dock, JSON.stringify(down));
    ok("back at the top: the dock only again", up.dock && !up.bar, JSON.stringify(up));
    ok("never two bottom bars in the same frame", both === 0, `${frames.length} frames sampled, ${both} with both`);

    // 3. Handover: Add from the bar, then View Cart opens the cart drawer.
    await page.evaluate(() => { const r = document.querySelector(".pdp-add-row").getBoundingClientRect(); window.scrollTo({ top: scrollY + r.bottom + 80, behavior: "instant" }); });
    await page.waitForTimeout(600);
    const barButton = page.locator("[data-pdp-bar] button");
    await barButton.click();
    await page.waitForTimeout(500);
    const label = (await barButton.innerText()).trim();
    const count = await page.evaluate(() => JSON.parse(localStorage.getItem("jojo-usafi.cart.v1") || "[]").find(l => l.sku === "EP01-A02")?.quantity ?? 0);
    ok("bar Add puts this size in the cart and turns into View Cart", count === 1 && /View Cart/.test(label), `qty ${count}, button "${label}"`);
    await barButton.click();
    // The new side drawer is a native modal <dialog>.
    const drawer = page.locator("dialog[open], [role=dialog][aria-modal=true]");
    await drawer.first().waitFor({ timeout: 5000 });
    await page.waitForTimeout(700);
    const covered = await page.evaluate(onScreen);
    ok("View Cart opens the cart drawer; no bottom bar shows over it", (await drawer.count()) > 0 && !covered.bar && !covered.dock, JSON.stringify(covered));
    await page.keyboard.press("Escape");
    await page.waitForTimeout(700);
    const after = await page.evaluate(onScreen);
    ok("closing the drawer brings the Add bar back (still scrolled past Add)", after.bar && !after.dock, JSON.stringify(after));
    ok("no page errors", errors.length === 0, errors.join(" | "));
    await ctx.close();
  }

  // 4. Zoom and Back inside the new navigation.
  {
    const { ctx, page } = await open(`/product/${SLUG}`);
    await page.locator("[data-pdp=frame] [data-pdp=zoom]").click();
    await page.locator("[role=dialog][aria-modal=true]").waitFor();
    const during = await page.evaluate(onScreen);
    ok("zoom open: no bottom bar over it", !during.dock && !during.bar, JSON.stringify(during));
    await page.goBack();
    await page.waitForTimeout(500);
    const back = await page.evaluate(onScreen);
    ok("Back closes the zoom, stays on the product, the dock returns", page.url().endsWith(SLUG) && (await page.locator("[role=dialog][aria-modal=true]").count()) === 0 && back.dock, page.url().replace(base, ""));
    await ctx.close();
  }

  // 5. Language switch from the menu.
  {
    const { ctx, page } = await open(`/product/${SLUG}`);
    await page.locator('[data-qa="mobile-dock"] [data-qa-anchor="menu"]').click();
    await page.locator("[data-choose-language]").click();
    await page.locator('[role=dialog] button[lang="sw"]').click();
    await page.waitForURL(`**/sw/product/${SLUG}`, { timeout: 10000 });
    await page.waitForFunction(() => !document.querySelector('[data-pdp="area"] [aria-busy="true"]'));
    // The visible label (the button also holds "View Cart", faded out, for the in-cart glide).
    const add = (await page.locator('.pdp-add-row > button > span[aria-hidden="false"]').innerText()).trim();
    const lang = await page.evaluate(() => document.documentElement.lang);
    const mainLang = await page.evaluate(() => document.querySelector(".jojo-storefront, main")?.closest("[lang]")?.getAttribute("lang"));
    ok("menu → language → Kiswahili opens the same product in Kiswahili", add === "Weka Kikapuni" && page.url().endsWith(`/sw/product/${SLUG}`), `${page.url().replace(base, "")}, "${add}", html lang "${lang}", content lang "${mainLang}"`);
    await ctx.close();
  }
} finally { await browser.close(); }
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
process.exitCode = results.every(Boolean) ? 0 : 1;
