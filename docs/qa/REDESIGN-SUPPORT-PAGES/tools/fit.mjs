// Does Track Order's form (both fields AND the button) fit between the header and the bottom bar
// on arrival? Local only.  node fit.mjs [sizes e.g. 320x568,360x640] [outDir]
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const BASE = process.env.SUPPORT_BASE ?? "http://[::1]:3407";
const sizes = (process.argv[2] ?? "320x568,360x640").split(",").map(s => s.split("x").map(Number));
const out = process.argv[3] ?? join(tmpdir(), "jojo-support", "fit");
mkdirSync(out, { recursive: true });
const rows = [];
const browser = await chromium.launch();
for (const lang of ["en", "sw"]) for (const [w, h] of sizes) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  await context.route("**/*", r => { const u = new URL(r.request().url()); return (u.port === "3407" || u.port === "54321") && u.pathname !== "/api/events" ? r.continue() : r.abort(); });
  await context.addInitScript(l => localStorage.setItem("jojo-usafi.locale.v1", l), lang);
  const page = await context.newPage();
  await page.goto(BASE + (lang === "sw" ? "/sw" : "") + "/track-order", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => {
    const vh = innerHeight;
    const fixed = [...document.querySelectorAll("body *")].filter(el => { const s = getComputedStyle(el); return (s.position === "fixed" || s.position === "sticky") && s.display !== "none" && s.visibility !== "hidden"; })
      .map(el => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width > innerWidth / 2 && r.height > 20 && r.height < 200);
    const top = Math.max(0, ...fixed.filter(({ r }) => r.top <= 1).map(({ r }) => r.bottom));
    const bottoms = fixed.filter(({ r }) => r.bottom >= vh - 1 && r.top > vh / 2);
    const bar = Math.min(vh, ...bottoms.map(({ r }) => r.top));
    const box = sel => { const el = document.querySelector(sel); if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
    const parts = { title: box(".sp-title"), sub: box(".sp-sub"), order: box("#order-number"), orderHelp: box("#track-order-help"), phone: box("#phone"), phoneHelp: box("#track-phone-help"), button: box(".sp-form button[type=submit]") };
    return {
      headerBottom: Math.round(top), barTop: Math.round(bar),
      barWho: bottoms.map(({ el }) => el.tagName.toLowerCase() + "." + String(el.className).split(" ")[0]).slice(0, 2),
      parts,
      fits: !!(parts.order && parts.button && parts.order.top >= top && parts.button.bottom <= bar),
      spare: parts.button ? Math.round(bar - parts.button.bottom) : null,
    };
  });
  rows.push({ lang, size: `${w}x${h}`, ...m });
  console.log(`${lang} ${w}x${h}  header ${m.headerBottom}  bar ${m.barTop} (${m.barWho.join(",")})  order ${m.parts.order?.top}-${m.parts.order?.bottom}  phone ${m.parts.phone?.top}-${m.parts.phone?.bottom}  button ${m.parts.button?.top}-${m.parts.button?.bottom}  spare ${m.spare}  ${m.fits ? "FITS" : "DOES NOT FIT"}`);
  await page.screenshot({ path: join(out, `arrival-${lang}-${w}x${h}.png`) });
  await context.close();
}
await browser.close();
writeFileSync(join(out, "fit.json"), JSON.stringify(rows, null, 1));
