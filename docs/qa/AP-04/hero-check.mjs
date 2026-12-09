import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch(),rows=[];
try{
 const context=await browser.newContext();await context.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en"));
 await context.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
 const page=await context.newPage();
 for(const width of [320,390,430,768,1024,1440,1920,3440]){
 await page.setViewportSize({width,height:900});await page.goto("http://localhost:3016");await page.waitForTimeout(800);
 const data=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,src:document.querySelector("main .showroom-backdrop").currentSrc,box:document.querySelector("main .showroom-canvas").getBoundingClientRect().toJSON(),resources:performance.getEntriesByType("resource").filter(r=>/showroom-panorama/.test(r.name)).map(r=>r.name)}));
 assert.ok(data.scrollWidth<=width);assert.ok(data.src.endsWith(".avif"));assert.ok(data.resources.every(r=>!r.endsWith(".webp")));rows.push(data);
 if([390,1440,3440].includes(width))await page.screenshot({path:"docs/qa/AP-04/hero-"+width+".jpg",type:"jpeg",quality:65});
 }
 await context.close();fs.writeFileSync("docs/qa/AP-04/hero-check.json",JSON.stringify(rows,null,2));console.log("PASS eight widths; AVIF selected; no fallback double-download");
}finally{await browser.close();}
