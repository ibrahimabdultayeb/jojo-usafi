// Reconcile checks a-e with the real NAV dock. Server on :3005.  node docs/qa/MOB-UX-R1-HOME-B/reconcile.mjs
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "reconcile");
mkdirSync(out, { recursive: true });
const results = [];
const browser = await chromium.launch();
for (const [w, h] of [[360, 640], [390, 844], [844, 390]]) for (const locale of ["en", "sw"]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(600);
  const tag = `${w}x${h}-${locale}`;
  const r = { tag, errors };
  const toBottom = async () => { await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await page.waitForTimeout(700); };

  // (a) gap below the footer at the very bottom
  await toBottom();
  r.a = await page.evaluate(() => {
    const f = document.querySelector(".showroom-footer").getBoundingClientRect();
    const dock = document.querySelector('[data-qa="mobile-dock"]');
    const d = dock ? dock.getBoundingClientRect() : null;
    const dockShown = !!d && getComputedStyle(dock).display !== "none" && d.height > 0;
    const root = document.documentElement;
    const store = document.querySelector(".jojo-storefront");
    return {
      gapBelowFooter: Math.round(innerHeight - f.bottom),
      dockShown, dockHeight: d ? Math.round(d.height) : 0, dockTop: d ? Math.round(d.top) : null,
      barVar: root.style.getPropertyValue("--bottom-bar-h"), barAttr: root.getAttribute("data-bottom-bar"),
      storefrontPadBottom: getComputedStyle(store).paddingBottom, footerPadBottom: getComputedStyle(document.querySelector(".showroom-footer")).paddingBottom,
      pageEndGap: Math.round(document.documentElement.scrollHeight - (scrollY + f.bottom)),
    };
  });
  await page.screenshot({ path: join(out, `bottom-${tag}.jpg`), type: "jpeg", quality: 55 });

  // (b) accordions + closing CTA tappable above the dock
  if (w < 640) {
    const heads = page.locator(".showroom-footer-title-phone button");
    const tapOk = [];
    for (let i = 0; i < 3; i++) {
      await toBottom();
      const covered = await heads.nth(i).evaluate((el) => { const b = el.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !(e && el.contains(e)); });
      await heads.nth(i).tap(); await page.waitForTimeout(450);
      const open = await page.locator(".showroom-footer-title-phone button[aria-expanded=true]").count();
      tapOk.push({ covered, open });
    }
    await toBottom();
    r.b = { accordions: tapOk };
    await page.screenshot({ path: join(out, `footer-open-${tag}.jpg`), type: "jpeg", quality: 55 });
  } else r.b = { accordions: "n/a (two-column footer at this width)" };
  await page.evaluate(() => { const c = document.querySelector(".showroom-closing"); const b = c.getBoundingClientRect(); scrollTo({ top: b.top + scrollY + b.height - innerHeight + 4, behavior: "instant" }); });
  await page.waitForTimeout(600);
  r.b.cta = await page.evaluate(() => {
    const btn = document.querySelector(".showroom-closing .showroom-button"); const b = btn.getBoundingClientRect();
    const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    const dock = document.querySelector('[data-qa="mobile-dock"]'); const d = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect() : null;
    return { w: Math.round(b.width), h: Math.round(b.height), hit: !!(e && btn.contains(e)), aboveDock: !d || b.bottom <= d.top + 1, inViewport: b.top >= 0 && b.bottom <= innerHeight };
  });

  // (c) shelf card vs shop card
  await page.evaluate(() => { const s = document.querySelector("#featured-products"); scrollTo({ top: s.getBoundingClientRect().top + scrollY - 64, behavior: "instant" }); });
  await page.waitForTimeout(700);
  r.c = await page.evaluate(() => {
    const card = document.querySelector(".showroom-shelf-card"); const cs = getComputedStyle(card); const b = card.getBoundingClientRect();
    const img = card.querySelector(".showroom-shelf-image").getBoundingClientRect();
    const rail = document.querySelector(".showroom-shelf-rail").getBoundingClientRect();
    const vis = [...document.querySelectorAll(".showroom-shelf-card")].reduce((n, c) => { const q = c.getBoundingClientRect(); return n + Math.max(0, Math.min(q.right, innerWidth) - Math.max(q.left, 0)) / q.width; }, 0);
    return { radius: cs.borderRadius, shadow: cs.boxShadow.slice(0, 60), bg: cs.backgroundColor, w: Math.round(b.width), h: Math.round(b.height), imgW: Math.round(img.width), imgH: Math.round(img.height), visible: +vis.toFixed(2), railOverflow: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  await page.screenshot({ path: join(out, `shelf-${tag}.jpg`), type: "jpeg", quality: 55 });

  // (d) hero chips + trust row, Shop By Need clears the dock
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
  r.d = await page.evaluate(() => {
    const vis = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return getComputedStyle(e).display !== "none" && b.height > 0 ? { h: Math.round(b.height), chips: e.children.length } : false; };
    return { chips: vis(".showroom-hero-copy .showroom-chips"), proof: vis(".showroom-hero-copy .showroom-proof") };
  });
  await page.screenshot({ path: join(out, `hero-${tag}.jpg`), type: "jpeg", quality: 55 });
  await page.evaluate(() => { const s = document.querySelector("#shop-by-need"); scrollTo({ top: s.getBoundingClientRect().top + scrollY - 64, behavior: "instant" }); });
  await page.waitForTimeout(800);
  r.d.needs = await page.evaluate(() => {
    const dock = document.querySelector('[data-qa="mobile-dock"]'); const d = dock && getComputedStyle(dock).display !== "none" ? dock.getBoundingClientRect() : null;
    const els = [...document.querySelectorAll("#shop-by-need a, #shop-by-need button")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.top < innerHeight && b.bottom > 0; });
    const lowest = Math.max(...els.map((e) => e.getBoundingClientRect().bottom));
    return { dockTop: d ? Math.round(d.top) : null, lowestControlBottom: Math.round(lowest), clears: !d || lowest <= d.top + 1 };
  });
  await page.screenshot({ path: join(out, `needs-${tag}.jpg`), type: "jpeg", quality: 55 });
  results.push(r);
  await ctx.close();
}
// /shop card reference at 390
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  await page.goto("http://localhost:3005/shop", { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(800);
  const shop = await page.evaluate(() => {
    const el = document.querySelector("main li article, main [data-qa='product-card'], main .product-card") || document.querySelector("main ul li");
    if (!el) return null; const cs = getComputedStyle(el); return { radius: cs.borderRadius, shadow: cs.boxShadow.slice(0, 60), bg: cs.backgroundColor, tag: el.tagName + "." + el.className.toString().slice(0, 50) };
  });
  results.push({ tag: "shop-card-390", shop });
  await page.screenshot({ path: join(out, "shop-390-en.jpg"), type: "jpeg", quality: 55 });
  await ctx.close();
}
await browser.close();
writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results.map((r) => ({ tag: r.tag, err: r.errors?.length, a: r.a && { gap: r.a.gapBelowFooter, dock: r.a.dockShown, dockH: r.a.dockHeight, var: r.a.barVar, sp: r.a.storefrontPadBottom, fp: r.a.footerPadBottom }, b: r.b, c: r.c, d: r.d, shop: r.shop })), null, 1));
