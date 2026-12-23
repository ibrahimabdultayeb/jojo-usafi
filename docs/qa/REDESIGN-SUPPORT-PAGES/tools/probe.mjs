// Small DOM probe for one page (local only): prints the elements under a point of the full page,
// and the box of a few selectors.  node probe.mjs <path> <width>x<height> <y> [selector,...]
import { chromium } from "playwright";

const [route = "/track-order", size = "390x844", y = "860", sels = ".sp-page,main,footer"] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 1024, hasTouch: width < 1024, reducedMotion: "reduce" });
await context.route("**/*", r => { const u = new URL(r.request().url()); return (u.port === "3407" || u.port === "54321") && u.pathname !== "/api/events" ? r.continue() : r.abort(); });
await context.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en"));
const page = await context.newPage();
await page.goto((process.env.SUPPORT_BASE ?? "http://[::1]:3407") + route, { waitUntil: "load" });
await page.waitForTimeout(800);
console.log(await page.evaluate(([y, sels]) => {
  const out = [];
  for (const sel of sels.split(",")) {
    const el = document.querySelector(sel);
    if (!el) { out.push(`${sel}: none`); continue; }
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    out.push(`${sel}: top ${Math.round(r.top + scrollY)} bottom ${Math.round(r.bottom + scrollY)} h ${Math.round(r.height)} pad-b ${s.paddingBottom} bg ${s.backgroundColor}`);
  }
  // Elements whose box spans the given page y, innermost last.
  const hits = [...document.querySelectorAll("body *")].filter(el => { const r = el.getBoundingClientRect(); return r.top + scrollY <= y && r.bottom + scrollY >= y && r.width > innerWidth / 2; })
    .map(el => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${String(el.className).split(" ").slice(0, 3).join(".")}`);
  out.push(`at y=${y}: ${hits.slice(-6).join(" > ")}`);
  return out.join("\n");
}, [Number(y), sels]));
await browser.close();
