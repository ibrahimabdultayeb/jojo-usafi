// UX-06 spot checks the generic capture cannot see: pseudo-element hit areas, header search width, card title lines.
import { chromium } from "playwright";
const BASE = "http://localhost:3017";
const b = await chromium.launch(); const out = {};
for (const w of [360, 390]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); await ctx.addInitScript(() => localStorage.setItem("jojo-usafi.locale.v1", "en"));
  const p = await ctx.newPage(); await p.goto(BASE + "/", { waitUntil: "networkidle" });
  out[`hotspots@${w}`] = await p.$$eval(".showroom-stand-product", (els) => els.map((e) => { const s = getComputedStyle(e, "::after"); const r = e.getBoundingClientRect(); return { link: `${Math.round(r.width)}x${Math.round(r.height)}`, hitArea: `${Math.round(parseFloat(s.width))}x${Math.round(parseFloat(s.height))}` }; }));
  await p.goto(BASE + "/shop", { waitUntil: "networkidle" });
  out[`cardTitles@${w}`] = await p.$$eval("main article h3", (els) => { const heights = els.slice(0, 8).map((e) => Math.round(e.getBoundingClientRect().height)); const lines = els.map((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))); return { heights, maxLines: Math.max(...lines), clamp: getComputedStyle(els[0]).webkitLineClamp }; });
  out[`tabsMask@${w}`] = await p.$eval(".filter-tabs-scroll", (e) => ({ mask: getComputedStyle(e).maskImage.slice(0, 60), anim: getComputedStyle(e).animationName }));
  await ctx.close();
}
for (const w of [900, 1024, 1100, 1199, 1280]) for (const loc of ["en", "sw"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 } }); await ctx.addInitScript((l) => localStorage.setItem("jojo-usafi.locale.v1", l), loc);
  const p = await ctx.newPage(); await p.goto(BASE + (loc === "sw" ? "/sw" : "/"), { waitUntil: "networkidle" });
  out[`search@${loc}-${w}`] = await p.$eval(".showroom-header-search", (e) => { const i = e.querySelector("input"); return { field: Math.round(e.getBoundingClientRect().width), input: Math.round(i.getBoundingClientRect().width), placeholderFits: i.scrollWidth <= i.clientWidth + 1 }; });
  await ctx.close();
}
await b.close(); console.log(JSON.stringify(out, null, 1));
