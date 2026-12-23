import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

// Separate, instrumented diagnostic. Keep its samples out of the cold-run medians.
const origin="http://127.0.0.1:3402", db="http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:"block"});
  await page.route("**/*", route=>[origin,db].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
  await page.addInitScript(()=>{
    localStorage.setItem("jojo-usafi.locale.v1","en");
    window.addMilestones={};
    const selector=".product-tile [data-open=false] > button";
    const observer=new MutationObserver(()=>{
      const el=document.querySelector(selector);
      if(!el) return;
      window.addMilestones.markup ??= performance.now();
      if(el.getAttribute("aria-busy")==="false" && !el.disabled) {
        window.addMilestones.enabled=performance.now();
        observer.disconnect();
        el.click();
      }
    });
    observer.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["aria-busy"]});
  });
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000});
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.start");
  await page.goto(origin+"/shop",{waitUntil:"commit"});
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")||"[]").some(line=>line.quantity===1));
  const {profile}=await cdp.send("Profiler.stop");
  const scriptCPU=new Map();
  const nodes=new Map(profile.nodes.map(n=>[n.id,n]));
  for(let i=0;i<profile.samples.length;i++){
    const frame=nodes.get(profile.samples[i]).callFrame;
    const file=frame.url.startsWith(origin)?new URL(frame.url).pathname.replace("/_next/static/chunks/",""):frame.functionName||"(anonymous)";
    scriptCPU.set(file,(scriptCPU.get(file)||0)+profile.timeDeltas[i]/1000);
  }
  const milestones=await page.evaluate(()=>({...window.addMilestones,observedSaved:performance.now(),
    documentReceived:performance.getEntriesByType("navigation")[0].responseEnd,
    lastScript:Math.max(...performance.getEntriesByType("resource").filter(e=>e.name.split("?")[0].endsWith(".js")).map(e=>e.responseEnd))}));
  const result={milestones,sampledMs:Object.fromEntries([...scriptCPU].sort((a,b)=>b[1]-a[1]).slice(0,20).map(([k,v])=>[k,Math.round(v)]))};
  fs.writeFileSync(new URL("profile-shop.json",import.meta.url),JSON.stringify(result,null,2)+"\n");
  console.log(result);
} finally {await browser.close();}
