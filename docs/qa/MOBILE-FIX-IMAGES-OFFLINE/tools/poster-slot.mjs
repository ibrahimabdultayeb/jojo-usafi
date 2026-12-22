// The Surfex video poster (public/showroom/surfex-poster.webp, 960x540, no transparency):
// how wide is the video it covers? A <video poster> cannot take a srcset.
import { chromium } from "playwright";

const BASE = "http://127.0.0.1:3403";
const browser = await chromium.launch();
try {
  for (const [w, h, dpr] of [[390, 844, 3], [768, 1024, 2], [1440, 900, 2], [1920, 1080, 1]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 1024, hasTouch: w < 1024, reducedMotion: "reduce" });
    await ctx.route("**/*", r => ["http://127.0.0.1:3403", "http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin) ? r.continue() : r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem("jojo-usafi.locale.v1", "en"); } catch {} });
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "load" });
    let info = null;
    for (let i = 0; i < 20 && !info; i++) {
      info = await page.evaluate(() => {
        const v = [...document.querySelectorAll("video")].find(el => (el.getAttribute("poster") ?? "").includes("surfex-poster"));
        if (!v || !v.getClientRects().length) return null;
        v.scrollIntoView({ block: "center" });
        const r = v.getBoundingClientRect();
        return { css: [Math.round(r.width), Math.round(r.height)], fit: getComputedStyle(v).objectFit };
      });
      if (!info) await new Promise(r => setTimeout(r, 400));
    }
    console.log(`${w}x${h}@${dpr}x`, JSON.stringify(info), info ? `needs ${Math.round(info.css[0] * dpr)} px wide at this density; poster is 960` : "no Surfex video on this build");
    await ctx.close();
  }
} finally {
  await browser.close();
}
