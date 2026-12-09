import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch(),results=[];
try{for(const locale of ["en","sw"]){
const context=await browser.newContext({viewport:{width:390,height:900}});
await context.route("**/*",r=>r.request().method()==="GET"?r.continue():r.abort());
await context.addInitScript(l=>{localStorage.setItem("jojo-usafi.locale.v1",l);sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");},locale);
const page=await context.newPage(),base="http://localhost:3015"+(locale==="sw"?"/sw":"");
await page.goto(base+"/qa02-nonexistent");
const href=(locale==="sw"?"/sw":"")+"/shop";
const hiddenFirst=await page.locator('a[href="'+href+'"]').first().isVisible()===false;
await page.locator('main a[href="'+href+'"]').click();await page.waitForURL(base+"/shop");
results.push({locale,recoveryPassed:true,qaFirstMatchHidden:hiddenFirst});
await page.getByRole("button",{name:/^(Add .* to cart|Weka .* kikapuni)$/}).first().click();
await page.waitForTimeout(3100);
await page.evaluate(()=>{
const r=window.__trace={start:performance.now(),input:null,paint:null};
document.addEventListener("pointerdown",()=>{r.input=performance.now();},{capture:true,once:true});
function tick(){if(r.input!==null&&!document.querySelector('button[aria-label^="Reduce quantity"],button[aria-label^="Punguza idadi"]'))r.paint=performance.now();else requestAnimationFrame(tick);}requestAnimationFrame(tick);
});
await page.getByRole("button",{name:/^(Reduce quantity|Punguza idadi)/}).first().click();
await page.waitForFunction(()=>window.__trace.paint!==null);
const timing=await page.evaluate(()=>({inputToFeedback:window.__trace.paint-window.__trace.input,automationToFeedback:window.__trace.paint-window.__trace.start}));
assert.ok(timing.inputToFeedback<=100);results.push({locale,quantity:timing});
await context.close();
}}finally{await browser.close();fs.writeFileSync("docs/qa/UI-17/triage.json",JSON.stringify(results,null,2));console.log(JSON.stringify(results));}
