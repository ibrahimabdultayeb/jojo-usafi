import {chromium} from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
const phase=process.argv[2]??"before",base=process.env.QA02_BASE??"http://localhost:3016";
const dir=process.env.QA02_OUT??"docs/qa/AP-05";
const browser=await chromium.launch(),result={phase,commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),cases:[],complete:false};
fs.mkdirSync(dir,{recursive:true});
const save=()=>fs.writeFileSync(dir+"/"+phase+".json",JSON.stringify(result,null,2));
try{
for(let run=1;run<=(phase==="without-reservation"?1:3);run++)for(const width of [390,1440])for(const locale of ["en","sw"])for(const journey of ["shop","checkout"]){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block"});
 const blocked=[],errors=[];
 await context.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():(blocked.push(r.request().method()+" "+new URL(r.request().url()).pathname),r.abort()));
 await context.addInitScript(({locale,phase})=>{
  localStorage.setItem("jojo-usafi.locale.v1",locale);localStorage.removeItem("jojo-usafi.cart.v1");
  if(phase==="without-reservation"){const style=document.createElement("style");style.textContent="#main { min-height: 0 !important; }";if(document.documentElement)document.documentElement.append(style);else{const observer=new MutationObserver(()=>{if(document.documentElement){document.documentElement.append(style);observer.disconnect();}});observer.observe(document,{childList:true});}} window.ap05={shifts:[]};
  new PerformanceObserver(list=>{for(const e of list.getEntries())window.ap05.shifts.push({
   value:e.value,time:e.startTime,recentInput:e.hadRecentInput,
   sources:e.sources.map(s=>({tag:s.node?.tagName,classes:s.node?.className,text:s.node?.textContent?.slice(0,140),previous:s.previousRect.toJSON(),current:s.currentRect.toJSON()}))
  });}).observe({type:"layout-shift",buffered:true});
 },{locale,phase});
 const page=await context.newPage();page.on("pageerror",e=>errors.push(e.message));
 const prefix=locale==="sw"?"/sw":"";
 for(const route of (journey==="shop"?["/shop?category=vehicle-care","/shop"]:["/cart","/checkout"])){
  const response=await page.goto(base+prefix+route,{waitUntil:"load"});assert.equal(response.status(),200);
  await page.waitForTimeout(3600);
  const data=await page.evaluate(()=>{
   const entries=window.ap05.shifts.filter(e=>!e.recentInput);let max=0,sum=0,start=0,last=-Infinity;
   for(const e of entries){if(e.time-last>1000||e.time-start>5000){sum=0;start=e.time;}sum+=e.value;max=Math.max(max,sum);last=e.time;}
   return {...window.ap05,cls:max,qaSum:entries.reduce((s,e)=>s+e.value,0),overflow:document.documentElement.scrollWidth>innerWidth,gutter:getComputedStyle(document.documentElement).scrollbarGutter,mainMinHeight:getComputedStyle(document.querySelector("main")).minHeight,heading:document.querySelector("main h1")?.textContent};
  });
  result.cases.push({run,width,locale,journey,route,...data});save();
  console.log(phase,run,width,locale,route,data.cls.toFixed(5));
  assert.ok(!data.overflow);assert.ok(data.heading);
  if(phase==="after")assert.ok(data.cls<.05,"CLS target "+locale+route);
  if(run===1&&route==="/checkout")await page.screenshot({path:dir+"/"+phase+"-"+locale+"-"+width+".jpg",type:"jpeg",quality:60});
 }
 assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);await context.close();
}
result.complete=true;save();
}finally{await browser.close();}
