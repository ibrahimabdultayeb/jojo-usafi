import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
const phase=process.argv[2]??"after", browser=await chromium.launch(),rows=[];
try{
for(const reducedMotion of ["no-preference","reduce"]){
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion});
 await context.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
 await context.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en")); const page=await context.newPage();await page.goto("http://localhost:3016");await page.locator("main .logoloop__track:visible").waitFor();
 await page.locator("main .logoloop__track:visible").scrollIntoViewIfNeeded();await page.mouse.move(0,0);await page.waitForTimeout(1800);
 const position=()=>page.locator("main .logoloop__track:visible").evaluate(el=>getComputedStyle(el).transform);
 const first=await position();await page.waitForTimeout(1000);const last=await position();
 rows.push({reducedMotion,first,last,moved:first!==last});
 if(phase==="after"){assert.equal(first===last,reducedMotion==="reduce");}
 await context.close();
}
if(phase==="after"){
 const context=await browser.newContext();await context.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en")); const page=await context.newPage();
 await context.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():r.abort());
 for(const width of [320,390,430,768,1024,1440,1920,3440]){
  await page.setViewportSize({width,height:900});
  for(const locale of ["","/sw"]){
   await page.goto("http://localhost:3016"+locale+"/cart");await page.waitForTimeout(600);
   const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,minHeight:getComputedStyle(document.querySelector("main")).minHeight}));
   assert.ok(geometry.scroll<=width);rows.push({width,locale,geometry});
  }
 }
 await page.setViewportSize({width:1440,height:900});await page.goto("http://localhost:3016");await page.waitForTimeout(800);
 await page.screenshot({path:"docs/qa/AP-04/after-home.jpg",type:"jpeg",quality:65});
 await context.close();
}
fs.writeFileSync("docs/qa/AP-04/"+phase+"-visual.json",JSON.stringify(rows,null,2));console.log(rows);
}finally{await browser.close();}
