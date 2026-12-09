import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const source=readFileSync("docs/qa/UX-02/capture.mjs","utf8");
const simulate=new Function(source.slice(source.indexOf("const simulateBadges ="),source.indexOf("const kitchen ="))+"return simulateBadges;")();
const cls=readFileSync("src/components/product/ProductCard.tsx","utf8").match(/!product\.inStock && \(\s*<span className="([^"]+)"/)?.[1];
const browser=await chromium.launch();const out=[];
try { for(const loc of ["en","sw"]) {const page=await browser.newPage({viewport:{width:390,height:844}});await page.goto("http://localhost:3012"+(loc==="sw"?"/sw":"")+"/shop",{waitUntil:"networkidle"});await page.evaluate(()=>document.fonts.ready);const simulation=await simulate(page,{soldOut:loc==="sw"?"Imeisha":"Sold out",featured:loc==="sw"?"Imechaguliwa":"Featured",cls});const rowHeight=await page.locator("[data-ux02-sim] > div.pointer-events-none").evaluate(e=>e.getBoundingClientRect().height);out.push({loc,simulation,rowHeight});await page.close();}}finally{await browser.close();}
writeFileSync(new URL(process.argv[2]||"badge-before.json",import.meta.url),JSON.stringify(out,null,2));console.log(JSON.stringify(out));
