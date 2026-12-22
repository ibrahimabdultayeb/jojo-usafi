// Why do some sizes measure a zero-width shelf image or no 404 tiles?
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const browser = await chromium.launch();
try {
  for (const [w, h, path, sel] of [[1024, 800, "/", ".showroom-shelf-image img"], [640, 1024, "/", ".showroom-shelf-image img"], [820, 1024, "/no-such-page", ".recovery-tile img"], [360, 700, "/no-such-page", ".recovery-tile img"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: w < 1024, hasTouch: w < 1024 });
    await ctx.route("**/*", r => ["http://127.0.0.1:3403", "http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin) ? r.continue() : r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: "load" });
    for (const delay of [0, 1500]) {
      await new Promise(r => setTimeout(r, delay));
      const info = await page.evaluate(sel => {
        const imgs = [...document.querySelectorAll(sel)];
        const first = imgs[0];
        const chain = [];
        for (let n = first; n && n !== document.body; n = n.parentElement) { const r = n.getBoundingClientRect(); const s = getComputedStyle(n); chain.push(`${n.tagName.toLowerCase()}.${String(n.className).split(" ")[0]} ${Math.round(r.width)}x${Math.round(r.height)} ${s.display}${s.contentVisibility && s.contentVisibility !== "visible" ? " cv:" + s.contentVisibility : ""}`); if (chain.length > 5) break; }
        return { count: imgs.length, url: location.pathname, title: document.title.slice(0, 40), chain };
      }, sel);
      console.log(`${w}x${h} ${path} +${delay}ms`, JSON.stringify(info));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
