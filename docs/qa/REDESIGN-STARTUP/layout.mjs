import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";
const origin="http://127.0.0.1:3402", db="http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
const browser=await chromium.launch();
const log=[];
try {
  for (const lines of [0,20]) for (const [name,route] of Object.entries({shop:"/shop",home:"/",product:"/product/ozone-liquid-laundry-detergent-white-breeze-1500ml",cart:"/cart",checkout:"/checkout"})) {
    const page=await browser.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:"block"});
    await page.route("**/*",r=>[origin,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
    const cdp=await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000});
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    await page.addInitScript(lines=>{
      const seed="EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify(seed.slice(0,lines).map(sku=>({sku,quantity:1}))));
      localStorage.setItem("jojo-usafi.locale.v1","en");
      window.shifts=[];
      const label=node=>node?.tagName?.toLowerCase()+"."+Array.from(node?.classList||[]).slice(0,3).join(".");
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()) if(!e.hadRecentInput) window.shifts.push({
          ms:Math.round(e.startTime),score:e.value,sources:e.sources.map(s=>({
            node:label(s.node),parent:label(s.node?.parentElement),
            from:[s.previousRect.x,s.previousRect.y,s.previousRect.width,s.previousRect.height],
            to:[s.currentRect.x,s.currentRect.y,s.currentRect.width,s.currentRect.height]}))});
      }).observe({type:"layout-shift",buffered:true});
    },lines);
    await page.goto(origin+route);
    await page.waitForTimeout(1500);
    log.push({name,lines,shifts:await page.evaluate(()=>window.shifts)});
    await page.close();
  }
} finally {await browser.close();}
fs.writeFileSync(new URL("layout.json",import.meta.url),JSON.stringify(log,null,2)+"\n");
