import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir=path.resolve("docs/qa/UI-01");
await import("./build-fixture.mjs"); // Always build current source before measuring.
const browser=await chromium.launch();
const results=[];
try {
for(const width of [390,430,768,1024,1440,1920,3440]) for(const mode of ["inventory","media"]) for(const locale of ["en","sw"]) {
 const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"no-preference"});
 for(const state of ["forbidden","empty","filtered","error","loading","success"]){
  await page.goto(pathToFileURL(path.join(dir,"render/index.html")).href+"?"+new URLSearchParams({mode,locale,state,collapsed:"true"}));
  await page.locator(".admin-route-content").waitFor();
  if(state==="filtered")await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
  if(state==="loading"){
   const section=await page.locator(".admin-loading-state").boundingBox();
   const content=await page.locator(".admin-loading-center").boundingBox();
   if(!section||!content||Math.abs((section.x+section.width/2)-(content.x+content.width/2))>2||Math.abs((section.y+section.height/2)-(content.y+content.height/2))>2)throw new Error("Loader is not centered");
   if(await page.locator(".admin-loading-state.admin-card").count())throw new Error("Loader card");
  } else if(state!=="success"){
   const selector=".admin-state a, .admin-state button";
   const action=page.locator(selector).first();
   // Start from the document, then use only Tab to reach the state action.
   await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur()});
   let reached=false;
   for(let n=0;n<24;n++){await page.keyboard.press("Tab");if(await action.evaluate(el=>document.activeElement===el)){reached=true;break;}}
   if(!reached)throw new Error("Tab did not reach recovery "+state);
   if(["filtered","error"].includes(state)){await page.keyboard.press("Enter");await page.locator(state==="filtered"?".inventory-card":".admin-loading-center").waitFor();}
  }
  if(["loading","success"].includes(state))await page.screenshot({path:path.join(dir,"screenshots",[mode,locale,state,width,"collapsed-normal"].join("-")+".png"),fullPage:true});
  results.push({width,mode,locale,state,collapsed:true,motion:"normal",keyboard:"passed"});
 }
 await page.close();
}
fs.writeFileSync(path.join(dir,"keyboard-results.json"),JSON.stringify(results,null,2));
console.log("Passed "+results.length+" normal-motion/collapsed fixture checks");
}finally{await browser.close();}
