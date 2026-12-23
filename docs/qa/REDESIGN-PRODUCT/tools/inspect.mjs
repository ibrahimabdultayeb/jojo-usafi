// Prints boxes and key computed styles of product-page parts. Local server only.
// Usage: node inspect.mjs <slug> <width>x<height> [en|sw] [selector,selector]
import { chromium } from "playwright";

const base = process.env.BASE ?? "http://127.0.0.1:3403";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(base)) throw Error("local server only");
const [slug = "multix-multipurpose-detergent-lemon-fresh-5lt", size = "390x844", lang = "en", sel] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const selectors = (sel ?? "[data-pdp=frame],[data-pdp=hero],.pdp-pack,.pdp-dots,.pdp-zoom-label,.pdp-brandline,h1,.pdp-price,.pdp-price-row,.pdp-add-row").split(",");

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1024, isMobile: width < 1024 });
await ctx.addInitScript(l => { try { localStorage.setItem("jojo-usafi.locale.v1", l); sessionStorage.setItem("jojo-usafi.locale.applied.v1", "1"); } catch {} }, lang);
const page = await ctx.newPage();
await page.goto(`${base}${lang === "sw" ? "/sw" : ""}/product/${slug}`, { waitUntil: "networkidle" });
await page.waitForTimeout(300);
const out = await page.evaluate(list => list.map(s => {
  const el = document.querySelector(s);
  if (!el) return `${s}: MISSING`;
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  return `${s}: x=${r.x.toFixed(1)} y=${r.y.toFixed(1)} w=${r.width.toFixed(1)} h=${r.height.toFixed(1)} | pos=${cs.position} disp=${cs.display} margin=${cs.margin} pad=${cs.padding} bg=${cs.backgroundColor} ct=${cs.containerType} font=${cs.fontSize}/${cs.fontWeight}`;
}), selectors);
console.log(out.join("\n"));
await browser.close();
