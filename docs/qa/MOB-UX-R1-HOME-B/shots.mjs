// MOB-UX R1 HOME-B: screenshots + metrics of the HOME-B sections on phones. Server on :3005.
//   node docs/qa/MOB-UX-R1-HOME-B/shots.mjs <label>   -> docs/qa/MOB-UX-R1-HOME-B/<label>/*.jpg + metrics.json
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const label = process.argv[2] ?? "after";
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, label);
mkdirSync(out, { recursive: true });
const DEVICES = [[360, 640, 3], [390, 844, 3], [390, 734, 3], [412, 915, 2.6], [844, 390, 3], [768, 1024, 2]];
const metrics = [];
const browser = await chromium.launch();
for (const [w, h, dpr] of DEVICES) for (const locale of ["en", "sw"]) for (const reduced of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: w < 800 || h < 500, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("http://localhost:3005" + (locale === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  const gate = page.getByRole("button", { name: locale === "sw" ? /Endelea kwa Kiswahili/i : /Continue in English/i });
  if (await gate.count()) await gate.first().click().catch(() => {});
  await page.waitForTimeout(500);
  const tag = `${w}x${h}-${locale}${reduced ? "-rm" : ""}`;
  const shot = async (name, sel, where = "start") => {
    await page.evaluate(([s, p]) => {
      const el = document.querySelector(s);
      const nav = 64;
      const top = el.getBoundingClientRect().top + scrollY;
      const hgt = el.getBoundingClientRect().height;
      window.scrollTo(0, p === "end" ? top + hgt - innerHeight : top - nav);
    }, [sel, where]);
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(out, `${name}-${tag}.jpg`), type: "jpeg", quality: 60 });
  };
  const m = { tag, errors };
  await shot("shelf", "#featured-products");
  m.shelf = await page.evaluate(() => {
    const rail = document.querySelector(".showroom-shelf-rail");
    const cards = [...rail.querySelectorAll(".showroom-shelf-card")];
    const r = rail.getBoundingClientRect();
    const visible = cards.reduce((n, c) => { const b = c.getBoundingClientRect(); return n + Math.max(0, Math.min(b.right, innerWidth) - Math.max(b.left, 0)) / b.width; }, 0);
    const arrows = [...document.querySelectorAll(".showroom-shelf-buttons button")].map((b) => { const q = b.getBoundingClientRect(); return [Math.round(q.width), Math.round(q.height)]; });
    const adds = [...rail.querySelectorAll(".showroom-shelf-price button")].map((b) => { const q = b.getBoundingClientRect(); return Math.min(q.width, q.height); });
    const overflowX = document.documentElement.scrollWidth > innerWidth + 1;
    return { visibleCards: +visible.toFixed(2), arrows, minAdd: Math.min(...adds), overflowX };
  });
  await shot("surfex", ".showroom-surfex");
  m.surfex = await page.evaluate(() => { const v = document.querySelector(".showroom-surfex video"); return { preload: v.getAttribute("preload"), poster: !!v.poster, readyState: v.readyState, controls: v.controls }; });
  await shot("ordering-top", "#how-ordering-works");
  m.ordering = {};
  m.ordering.top = await page.evaluate(() => { const l = document.querySelector(".showroom-order-steps"); return { progress: l.style.getPropertyValue("--order-progress"), current: [...l.children].findIndex((li) => li.hasAttribute("data-current")), height: Math.round(document.querySelector("#how-ordering-works").getBoundingClientRect().height) }; });
  await shot("ordering-end", "#how-ordering-works", "end");
  m.ordering.end = await page.evaluate(() => { const l = document.querySelector(".showroom-order-steps"); const q = (s) => [...l.querySelectorAll(s)].map((e) => e.getBoundingClientRect()); const t = q(".showroom-step-text"); return { progress: l.style.getPropertyValue("--order-progress"), current: [...l.children].findIndex((li) => li.hasAttribute("data-current")), textClipped: t.some((b) => b.right > innerWidth + 1 || b.left < -1), overflowX: document.documentElement.scrollWidth > innerWidth + 1, minIcon: Math.min(...q(".showroom-step-icon").map((b) => Math.min(b.width, b.height))) }; });
  await shot("closing", ".showroom-closing");
  m.closing = await page.evaluate(() => { const b = document.querySelector(".showroom-closing .showroom-button").getBoundingClientRect(); const wrap = document.querySelector(".showroom-closing .showroom-wrap").getBoundingClientRect(); return { btnW: Math.round(b.width), btnH: Math.round(b.height), wrapW: Math.round(wrap.width) }; });
  await shot("footer-closed", ".showroom-footer", "end");
  m.footer = await page.evaluate(() => {
    const f = document.querySelector(".showroom-footer").getBoundingClientRect();
    const heads = [...document.querySelectorAll(".showroom-footer-title-phone button")].filter((b) => b.offsetParent).map((b) => Math.round(b.getBoundingClientRect().height));
    return { height: Math.round(f.height), headerHeights: heads, pageHeight: document.documentElement.scrollHeight };
  });
  if (m.footer.headerHeights.length) {
    const btns = page.locator(".showroom-footer-title-phone button");
    await btns.nth(0).click(); await page.waitForTimeout(400);
    await btns.nth(1).click(); await page.waitForTimeout(500);
    m.footer.openCount = await page.locator(".showroom-footer-title-phone button[aria-expanded=true]").count();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(out, `footer-open-${tag}.jpg`), type: "jpeg", quality: 60 });
  }
  metrics.push(m);
  await ctx.close();
}
await browser.close();
writeFileSync(join(out, "metrics.json"), JSON.stringify(metrics, null, 2));
console.log("done", metrics.length, "errors:", metrics.flatMap((m) => m.errors).length);
