// Public-read-only lab runner. Cart mutations are browser-local only.
import { chromium } from "playwright";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const phase=process.argv[2]??"before",profile=process.argv[3]??"mobile",only=process.argv[4],runs=Number(process.env.AP04_RUNS??3);
const folder="docs/qa/AP-04",out="docs/qa/UI-20"+"/"+phase+"-"+profile+".json";
const lib=fs.readFileSync("tmp/ap04-tools/node_modules/web-vitals/dist/web-vitals.attribution.iife.js","utf8");
const observe=fs.readFileSync(folder+"/observe.js","utf8"),mobile=profile==="mobile";
const preset={viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:mobile?3:1,isMobile:mobile,hasTouch:mobile};
const network={offline:false,latency:mobile?150:40,downloadThroughput:mobile?200000:1250000,uploadThroughput:mobile?93750:1250000};
const browser=await chromium.launch();
const result={phase,profile,revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),chromium:browser.version(),preset,network,cpu:mobile?4:1,webVitals:"5.1.0",cases:[],complete:false};
const save=()=>fs.writeFileSync(out,JSON.stringify(result,null,2)+"\n");
const routes=[["home","/"],["shop","/shop"],["category","/shop?category=laundry-care"],["product","/product/multix-multipurpose-detergent-lemon-fresh-5lt"],["cart","/cart"]].filter(([name])=>!only||only.split(",").includes(name));
save();
try {
 for(let run=1;run<=runs;run++) for(const locale of ["en","sw"]) for(const [name,path] of routes){
  const context=await browser.newContext({...preset,reducedMotion:"no-preference",serviceWorkers:"block"});
  const forbidden=[],errors=[],responses=new Map();
  await context.route("**/*",r=>["GET","HEAD"].includes(r.request().method())?r.continue():(forbidden.push(r.request().method()),r.abort()));
  await context.addInitScript(({locale,name})=>{
   localStorage.setItem("jojo-usafi.locale.v1",locale);
   if(name==="cart") localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A02",quantity:1},{sku:"EP05-A03",quantity:1}]));
  },{locale,name});
  await context.addInitScript({content:lib+"\n"+observe});
  const page=await context.newPage();
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error"&&/hydration|#418|did not match/i.test(m.text()))errors.push(m.text());});
  const cdp=await context.newCDPSession(page);
  await cdp.send("Network.enable");await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp.send("Network.emulateNetworkConditions",network);
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:mobile?4:1});
  cdp.on("Network.responseReceived",e=>responses.set(e.requestId,{url:new URL(e.response.url).pathname,type:e.type,mime:e.response.mimeType,status:e.response.status,bytes:0}));
  cdp.on("Network.loadingFinished",e=>{const r=responses.get(e.requestId);if(r)r.bytes=e.encodedDataLength;});
  const url="http://localhost:3015"+(locale==="sw"?"/sw"+(path==="/"?"":path):path);
  console.log(phase,profile,run,locale,name);
  const response=await page.goto(url,{waitUntil:"load",timeout:60000});
  assert.equal(response.status(),200,url);
  await page.waitForFunction(()=>window.ap04.headerReady!==null,{},{timeout:30000});
  await page.waitForTimeout(1500);
  if(name==="cart") assert.equal(await page.locator("main li").count(),2,"real cart items");
  const loadEnd=await page.evaluate(()=>performance.now()),initial=[...responses.values()].map(r=>({...r}));
  await page.locator('[data-qa-anchor="cart"]').click();
  await page.getByRole("dialog").waitFor();await page.waitForTimeout(160);
  await page.keyboard.press("Escape");await page.waitForTimeout(250);
  const scroll=await page.evaluate(()=>new Promise(resolve=>{
   const start=performance.now(),max=Math.min(document.documentElement.scrollHeight-innerHeight,5000),frames=[];
   let last=start;
   function frame(now){frames.push(now-last);last=now;const p=Math.min((now-start)/1600,1);scrollTo({top:max*p,behavior:"instant"});if(p<1)requestAnimationFrame(frame);else resolve({start,end:now,frames,max});}
   requestAnimationFrame(frame);
  }));
  await page.waitForTimeout(700);
  const diagnostics=await page.evaluate(()=>{
   const images=[...document.images].filter(i=>i.naturalWidth).map(i=>({src:new URL(i.currentSrc).pathname,natural:[i.naturalWidth,i.naturalHeight],box:[Math.round(i.getBoundingClientRect().width),Math.round(i.getBoundingClientRect().height)],dimensions:!!(i.getAttribute("width")&&i.getAttribute("height")),loading:i.loading}));
   const animated=document.getAnimations().map(a=>({target:a.effect?.target?.className,properties:[...new Set(a.effect?.getKeyframes().flatMap(f=>Object.keys(f)).filter(k=>!["offset","computedOffset","easing","composite"].includes(k)))]}));
   Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>"hidden"});document.dispatchEvent(new Event("visibilitychange"));
   return {metrics:window.ap04,images,animated,paints:performance.getEntriesByType("paint").map(e=>({name:e.name,start:e.startTime})),fonts:performance.getEntriesByType("resource").filter(e=>e.name.includes(".woff")).map(e=>({name:new URL(e.name).pathname,start:e.startTime,end:e.responseEnd})),overflow:document.documentElement.scrollWidth>innerWidth};
  });
  await page.waitForTimeout(50);diagnostics.metrics=await page.evaluate(()=>window.ap04);
  const resources=[...responses.values()],sum=(rs,type)=>rs.filter(r=>r.type===type).reduce((a,r)=>a+r.bytes,0);
  const fcp=diagnostics.metrics.vitals.FCP?.value??0;
  const blocking=diagnostics.metrics.longTasks.filter(t=>t.start>=fcp&&t.start<loadEnd).reduce((a,t)=>a+Math.max(0,t.duration-50),0);
  const scrollTasks=diagnostics.metrics.longTasks.filter(t=>t.start>=scroll.start&&t.start<scroll.end);
  const sample={run,locale,name,url:path,status:response.status(),loadEnd,lcp:diagnostics.metrics.vitals.LCP?.value??null,cls:diagnostics.metrics.vitals.CLS?.value??null,inp:diagnostics.metrics.vitals.INP?.value??null,blocking,headerReady:diagnostics.metrics.headerReady,jsBytes:sum(resources,"Script"),imageBytes:sum(resources,"Image"),initialJsBytes:sum(initial,"Script"),initialImageBytes:sum(initial,"Image"),scrollLongTasks:scrollTasks.length,scrollBlocking:scrollTasks.reduce((a,t)=>a+Math.max(0,t.duration-50),0),frameP95:[...scroll.frames].sort((a,b)=>a-b)[Math.floor(scroll.frames.length*.95)],errors,forbidden,resources,diagnostics};
  result.cases.push(sample);save();await context.close();
  assert.equal(errors.length,0,"hydration errors");assert.equal(forbidden.length,0,"non-read request");
  assert.notEqual(sample.lcp,null,"LCP missing");assert.notEqual(sample.cls,null,"CLS missing");assert.notEqual(sample.inp,null,"INP missing");
 }
 result.complete=true;save();
}finally{await browser.close();}
console.log("COMPLETE",out,result.cases.length);
