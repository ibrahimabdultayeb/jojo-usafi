import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const baseline=process.argv.includes("--baseline");
const browser=await chromium.launch();
const result={baseline,double:[],timings:[],close:[],errors:[]};
async function context(width,locale,first=false,reducedMotion="no-preference"){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion});
 await ctx.route("**/*",r=>r.request().method()==="GET"?r.continue():r.abort());
 if(!first)await ctx.addInitScript(locale=>{localStorage.setItem("jojo-usafi.locale.v1",locale);sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");},locale);
 const page=await ctx.newPage();page.on("pageerror",e=>result.errors.push(e.message));
 await page.goto("http://localhost:3015"+(locale==="sw"?"/sw":"/"));
 return {ctx,page};
}
async function trace(page,name,perform,kind){
 await page.evaluate(kind=>{
  const run=window.__ui17={start:performance.now(),input:null,paint:null,done:false};
  const event=kind==="escape"?"keydown":"pointerdown";
  const listener=e=>{if(kind!=="escape"||e.key==="Escape"){run.input=performance.now();document.removeEventListener(event,listener,true);}};
  document.addEventListener(event,listener,true);
  const frame=()=>{
   const changed=kind==="gate"?!document.querySelector('[role=dialog]'):kind==="escape"?!document.querySelector('dialog[data-entered]'):!document.querySelector('button[aria-label^="Reduce quantity"],button[aria-label^="Punguza idadi"]');
   if(run.input!==null&&changed){run.paint=performance.now();run.done=true;} else requestAnimationFrame(frame);
  };requestAnimationFrame(frame);
 },kind);
 await perform();
 await page.waitForFunction(()=>window.__ui17.done);
 const row=await page.evaluate(()=>({automationToFeedback:window.__ui17.paint-window.__ui17.start,inputToFeedback:window.__ui17.paint-window.__ui17.input}));
 result.timings.push({name,...row});
 if(!baseline)assert.ok(row.inputToFeedback<=100,JSON.stringify({name,...row}));
}
try{
 for(const locale of ["en","sw"])for(const width of [390,1440]){
  const {ctx,page}=await context(width,locale,true);
  await page.locator('[role=dialog] button[lang="'+locale+'"]').waitFor();
  await trace(page,"language gate "+locale+" "+width,()=>page.locator('[role=dialog] button[lang="'+locale+'"]').click(),"gate");
  await ctx.close();
 }
 const {ctx,page}=await context(390,"en");
 const cart=page.locator('[data-qa-anchor=cart]');
 for(let i=0;i<(baseline?5:20);i++){
  const box=await cart.boundingBox();
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2);await page.waitForTimeout(60);await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
  await page.waitForTimeout(500);
  const open=await page.locator("dialog[open]").count()===1;
  result.double.push({iteration:i+1,open});
  if(!baseline)assert.ok(open,"drawer closed on double activation "+i);
  if(open){await page.keyboard.press("Escape");await page.waitForFunction(()=>!document.querySelector("dialog[open]"));}
 }
 await ctx.close();
 for(const motion of ["no-preference","reduce"])for(const width of [390,1440]){
  const {ctx,page}=await context(width,"sw",false,motion);
  const cart=page.locator('[data-qa-anchor=cart]');
  await cart.click();await page.waitForTimeout(450);
  let focusTrap=true; for(let i=0;i<8;i++){await page.keyboard.press("Tab");const inside=await page.locator("dialog").evaluate(el=>el.contains(document.activeElement));focusTrap &&= inside;if(!baseline)assert.ok(inside);}
  await trace(page,"Escape sw "+width+" "+motion,()=>page.keyboard.press("Escape"),"escape");
  await page.waitForFunction(()=>!document.querySelector("dialog[open]"));
  assert.ok(await cart.evaluate(el=>el===document.activeElement));
  await cart.click();await page.waitForTimeout(450);
  await page.locator("dialog .slide-over-panel button").first().click();
  await page.waitForFunction(()=>!document.querySelector("dialog[open]"));
  assert.ok(await cart.evaluate(el=>el===document.activeElement));
  // At full mobile width the backdrop is completely covered; expose its real
  // hit area by moving the panel width only in this isolated dismissal probe.
  await cart.click();await page.waitForTimeout(450);
  if(width===390)await page.locator(".slide-over-panel").evaluate(el=>el.style.maxWidth="300px");
  await page.locator(".slide-over-backdrop").click({position:{x:12,y:400}});
  await page.waitForFunction(()=>!document.querySelector("dialog[open]"));
  assert.ok(await cart.evaluate(el=>el===document.activeElement));
  result.close.push({width,motion,escape:true,button:true,backdrop:true,focusTrap,focusReturn:true});
  await page.goto("http://localhost:3015/sw/shop");
  await page.getByRole("button",{name:/^Weka .* kikapuni$/}).first().click();
  await trace(page,"reduce to zero sw "+width+" "+motion,()=>page.getByRole("button",{name:/^Punguza idadi/}).first().click(),"quantity");
  await ctx.close();
 }
 assert.deepEqual(result.errors,[]);
 console.log(JSON.stringify(result));
}finally{await browser.close();fs.writeFileSync("docs/qa/UI-17/"+(baseline?"focused-before":"focused-after")+".json",JSON.stringify(result,null,2));}
