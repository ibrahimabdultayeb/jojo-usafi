import { chromium } from "playwright";
import { readFileSync,writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const before=process.argv.includes("--before");
const dir="tmp/UI-15-"+(before?"before":"after");
await page.route("http://ui15.test/**",route=>{
 const url=new URL(route.request().url());
 const file=url.pathname==="/"?"index.html":url.pathname.slice(1);
 return route.fulfill({body:readFileSync(dir+"/"+file),contentType:file.endsWith(".css")?"text/css":file.endsWith(".js")?"text/javascript":"text/html"});
});
const rows=[];
try{
 await page.goto("http://ui15.test/?busy");
 await page.getByRole("button",{name:"Submit fixture"}).click();
 await page.waitForTimeout(100);
 await page.screenshot({path:"docs/qa/UI-15/"+(before?"before":"after")+"-kinds.jpg",type:"jpeg",quality:50});
 if(!before){
  await page.goto("http://ui15.test/");
  const submit=page.getByRole("button",{name:"Submit fixture"}),initial=await submit.boundingBox();
  await submit.click();
  assert.equal(await submit.isDisabled(),true);
  const pending=await submit.boundingBox();
  assert.equal(initial.width,pending.width);
  assert.equal(initial.height,pending.height);
  const centred=await submit.evaluate(el=>{const b=el.getBoundingClientRect(),g=el.querySelector(".lattice-loader__grid").getBoundingClientRect();return Math.abs(b.x+b.width/2-g.x-g.width/2)<1 && Math.abs(b.y+b.height/2-g.y-g.height/2)<1;});
  assert.ok(centred);
  await page.waitForFunction(()=>!document.querySelector('button[aria-busy=true]'));
  assert.equal(await submit.locator(".lattice-loader").count(),0);
  for(const locale of ["en","sw"]) for(const width of [360,390,768,1024,1440,1920]) for(const collapsed of [false,true]){
   await page.setViewportSize({width,height:900});
   await page.goto("http://ui15.test/?workspace&locale="+locale+(collapsed?"&collapsed":""));
   const grid=page.locator(".lattice-loader__grid");
   const m=await grid.evaluate(el=>{const g=el.getBoundingClientRect(),w=document.querySelector(".admin-loading-state").getBoundingClientRect();return {dx:Math.abs(g.x+g.width/2-w.x-w.width/2),dy:Math.abs(g.y+g.height/2-w.y-w.height/2)};});
   assert.ok(m.dx<=8&&m.dy<=8,JSON.stringify({locale,width,collapsed,...m}));
   rows.push({locale,width,collapsed,...m});
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  const motion=await page.locator(".lattice-loader__run .lattice-loader__cell:not([data-hole])").first().evaluate(el=>({animation:getComputedStyle(el).animationName,opacity:getComputedStyle(el).opacity}));
  assert.equal(motion.animation,"none");assert.ok(Number(motion.opacity)>.3);
  writeFileSync("docs/qa/UI-15/fixture-results.json",JSON.stringify({button:"stable/centred/disabled/settled PASS",motion,rows},null,2));
 }
 console.log("fixture "+(before?"before capture":"24 admin centre cases, button, reduced motion")+" PASS");
}finally{await browser.close();}
