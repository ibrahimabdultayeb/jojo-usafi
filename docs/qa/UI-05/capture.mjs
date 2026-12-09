import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir=path.resolve("docs/qa/UI-05");

const browser=await chromium.launch({headless:true});
const results=[];
try {
for(const width of [390]) {
 for(const mode of ["inventory"]) for(const locale of ["en","sw"]) for(const state of ["forbidden","empty","filtered","error","signed-out"]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>{errors.push(e.message);console.log(e.message)});page.setDefaultTimeout(5000);
  await page.clock.install();
  await page.goto(pathToFileURL(path.resolve("tmp/UI-05-render/index.html")).href+"?"+new URLSearchParams({mode,locale,state}));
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
  await page.screenshot({path:path.join(dir,[mode,locale,state,width].join("-")+".jpg"),type:"jpeg",quality:75,fullPage:true});
  if(["empty","signed-out"].includes(state) && await target.getAttribute("href") !== (state === "empty" ? "/admin" : "/admin/sign-in")) throw new Error("Invalid action target");
  const fit=await page.locator(".admin-state-content").evaluate(el=>Array.from(el.querySelectorAll("h1,h2,p")).map(node=>({text:node.textContent,lines:Math.round(node.getBoundingClientRect().height/parseFloat(getComputedStyle(node).lineHeight)),clipped:node.scrollWidth>node.clientWidth})));
  if(fit.some(item=>item.clipped)) throw new Error("Clipped text");
  const bytes=fs.statSync(path.join(dir,[mode,locale,state,width].join("-")+".jpg")).size;
  if(bytes>150000) throw new Error("Image exceeds 150 KB");
  results.push({width,mode,locale,state,bytes,fit,motion:"reduce",overflow:false,actions:"passed"});
  if(state==="filtered"){
    await page.locator(".admin-state button").press("Enter");
    await page.locator(".inventory-card").waitFor();
  }
  if(state==="error"){
    await page.locator(".admin-state button").press("Enter");
    await page.locator(".admin-loading-center").waitFor();
  }
  if(state==="forbidden" && await target.getAttribute("href")!=="/admin")throw new Error("Invalid return target");

  await page.close();
 }
 console.log("Captured and checked width "+width);
}
console.log(JSON.stringify(results,null,2));
} finally {await browser.close();}
