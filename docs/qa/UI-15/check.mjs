import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const browser=await chromium.launch();
const results=[];
const centresOnly=process.argv.includes("--centres-only");
const base="http://localhost:3015";
async function idleCart(page) {
  await page.waitForTimeout(3100);
  const result=await page.locator('[data-qa-anchor=cart]').evaluate(el=>({
    loaders:el.querySelectorAll('.lattice-loader,[role=status]').length,
    running:el.getAnimations({subtree:true}).filter(a=>a.playState==="running").length
  }));
  assert.deepEqual(result,{loaders:0,running:0});
  return result;
}
try {
for(const locale of ["en","sw"]) for(const width of [360,390,768,1024,1440,1920]) {
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.addInitScript(({locale})=>{
    localStorage.setItem("jojo-usafi.locale.v1",locale);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
  },{locale});
  const page=await context.newPage();
  const prefix=locale==="sw"?"/sw":"";
  await page.route("**/*",async route=>{
    if(route.request().method()!=="GET") return route.abort();
    if(route.request().headers().rsc==="1" && new URL(route.request().url()).pathname===prefix+"/shop")
      await new Promise(resolve=>setTimeout(resolve,2200));
    await route.continue();
  });
  await page.goto(base+prefix+"/");
  await page.keyboard.press("Escape");
  if(!centresOnly) await idleCart(page);
  await page.locator('a[href="'+prefix+'/shop"]:visible').first().click();
  const loader=page.locator('.workspace-loader-route:visible .lattice-loader__grid, .workspace-loader-overlay:visible .lattice-loader__grid').first();
  await loader.waitFor({state:"visible",timeout:8000});
  await page.waitForTimeout(100);
  const m=await loader.evaluate(el=>{
    const r=el.getBoundingClientRect();
    const h=document.querySelector("header").getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2,expectedX:document.documentElement.clientWidth/2,expectedY:(h.bottom+innerHeight)/2};
  });
  const dx=Math.abs(m.x-m.expectedX),dy=Math.abs(m.y-m.expectedY);
  results.push({locale,width,...m,dx,dy});
  assert.ok(dx<=8 && dy<=8,JSON.stringify(results.at(-1)));
  if(width===390 || (width===1440 && locale==="en")) await page.screenshot({path:"docs/qa/UI-15/after-"+locale+"-"+width+".jpg",type:"jpeg",quality:50});
  await page.waitForFunction(()=>!document.querySelector(".workspace-loader-route,.workspace-loader-overlay"));
  if(centresOnly){await context.close();writeFileSync("docs/qa/UI-15/measurements.json",JSON.stringify(results,null,2));console.log(locale+" "+width+" final centre PASS");continue;}
  await idleCart(page);
  await page.locator('a[href="'+prefix+'/shop"]:visible').first().click();
  await idleCart(page);
  assert.equal(await page.locator(".lattice-loader:visible").count(),0,"same route settled");
  await page.goto(base+prefix+"/cart");
  await idleCart(page);
  await page.goBack();
  await idleCart(page);
  await page.goForward();
  await idleCart(page);
  await context.close();
  writeFileSync("docs/qa/UI-15/measurements.json",JSON.stringify(results,null,2));
  console.log(locale+" "+width+" centre PASS; cart load/same-route/back/forward PASS");
}
} finally { await browser.close(); }
