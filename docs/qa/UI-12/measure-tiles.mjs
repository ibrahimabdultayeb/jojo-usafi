import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch();
const out = [];
try {
  for (const locale of ["en", "sw"]) for (const width of [390,430]) {
    const page = await browser.newPage({viewport:{width,height:932},reducedMotion:"reduce"});
    await page.goto("http://localhost:3012"+(locale==="sw"?"/sw":"/"),{waitUntil:"networkidle"});
    await page.evaluate(()=>document.fonts.ready);
    const rows = await page.locator(".showroom-need-tile").evaluateAll(tiles=>tiles.map(t=>{
      const b=t.getBoundingClientRect();
      const box=s=>{const r=t.querySelector(s).getBoundingClientRect();return {top:r.top-b.top,height:r.height};};
      return {title:t.querySelector("h3").textContent,tileTop:b.top,height:b.height,eyebrow:box(".showroom-tile-copy > span"),heading:box("h3"),image:box(".showroom-tile-art"),cta:box(".showroom-tile-link")};
    }));
    out.push({locale,width,rows});
    await page.close();
  }
} finally { await browser.close(); }
writeFileSync(new URL(process.argv[2] || "tile-before.json",import.meta.url),JSON.stringify(out,null,2));
console.log(JSON.stringify(out));
