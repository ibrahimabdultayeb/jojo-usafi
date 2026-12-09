import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir=path.resolve("docs/qa/UI-01");
fs.mkdirSync(path.join(dir,"screenshots"),{recursive:true});
await import("./build-fixture.mjs"); // Always build current source before measuring.
const browser=await chromium.launch({headless:true});
const results=[];
try {
for(const width of [390,430,768,1024,1440,1920,3440]) {
 for(const mode of ["inventory","media"]) for(const locale of ["en","sw"]) for(const state of ["forbidden","empty","filtered","error","loading","slow"]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(5000);
  await page.clock.install();
  await page.goto(pathToFileURL(path.join(dir,"render/index.html")).href+"?"+new URLSearchParams({mode,locale,state}));
  await page.locator(".admin-route-content").waitFor();
  if(state==="filtered") await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
  if(state==="slow") await page.clock.fastForward(12001);
  if(["loading","slow"].includes(state)) await page.locator(".admin-loading-center").waitFor();
  else await page.locator(".admin-state").waitFor();
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  if(overflow) throw new Error("Horizontal overflow "+[width,mode,locale,state]);
  if(errors.length)throw new Error(errors.join(";"));
  const target=page.locator(".admin-state a, .admin-state button, .admin-loading-slow button").first();
  if(await target.count()) {
    await target.focus();
    if(!await target.evaluate(el=>el===document.activeElement))throw new Error("Unreachable action");
  }
  await page.screenshot({path:path.join(dir,"screenshots",[mode,locale,state,width].join("-")+".png"),fullPage:true});
  if(state==="filtered"){
    await page.locator(".admin-state button").press("Enter");
    await page.locator(".inventory-card").waitFor();
  }
  if(state==="error"){
    await page.locator(".admin-state button").press("Enter");
    await page.locator(".admin-loading-center").waitFor();
  }
  if(state==="forbidden" && await target.getAttribute("href")!=="/admin")throw new Error("Invalid return target");
  results.push({width,mode,locale,state,motion:"reduce",overflow:false,actions:"passed"});
  await page.close();
 }
 console.log("Captured and checked width "+width);
}
fs.writeFileSync(path.join(dir,"browser-results.json"),JSON.stringify(results,null,2));
} finally {await browser.close();}
