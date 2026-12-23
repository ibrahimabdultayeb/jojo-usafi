// Production build, isolated browser storage and loopback resources only.
// Keep the audit's timing, throttle, saved SKU and after-load observation window.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const base = "http://127.0.0.1:3404", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const [phase = "after", repeat = "6"] = process.argv.slice(2);
assert.match(phase, /^[a-z0-9-]+$/);
const browser = await chromium.launch();
const results = [];
try {
  for (let run=1;run<=Number(repeat);run++) for (const lang of ["en","sw"]) {
    const page = await browser.newPage({
      viewport: {width:360, height:640}, deviceScaleFactor:2, isMobile:true, hasTouch:true,
      locale:"en-GB", timezoneId:"Africa/Dar_es_Salaam", serviceWorkers:"block",
      userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    await page.route("**/*",r=>[base,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(lang=>{
      localStorage.setItem("jojo-usafi.locale.v1",lang);
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP20-A09",quantity:1}]));
      const stats=window.stats={shifts:[],long:[]};
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()) if(!e.hadRecentInput) stats.shifts.push([Math.round(e.startTime),e.value,
          e.sources.map(s=>s.node?.tagName+"."+String(s.node?.className).slice(0,44))]);
      }).observe({type:"layout-shift",buffered:true});
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()) stats.long.push([Math.round(e.startTime),Math.round(e.duration)]);
      }).observe({type:"longtask",buffered:true});
    },lang);
    const cdp=await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000});
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    const requests=new Map();
    let clock;
    cdp.on("Network.requestWillBeSent",({requestId,request,timestamp,type})=>{
      const url=new URL(request.url);
      if(![base,db].includes(url.origin)) return;
      clock??=timestamp;
      const headers=Object.fromEntries(Object.entries(request.headers).map(([k,v])=>[k.toLowerCase(),v]));
      requests.set(requestId,{path:url.pathname,kind:type.toLowerCase(),start:Math.round((timestamp-clock)*1000),
        priority:request.initialPriority,rsc:url.searchParams.has("_rsc"),
        prefetch:!!headers["next-router-prefetch"]||headers.purpose==="prefetch"});
    });
    cdp.on("Network.loadingFinished",({requestId,encodedDataLength,timestamp})=>{
      const r=requests.get(requestId);
      if(r) Object.assign(r,{bytes:encodedDataLength,end:Math.round((timestamp-clock)*1000)});
    });
    const start=Date.now();
    await page.goto(base+(lang==="sw"?"/sw":"")+"/shop",{waitUntil:"commit",timeout:120000});
    await page.waitForSelector(".shop-title h1",{timeout:120000});
    const textMs=Date.now()-start;
    const card=page.locator("[data-family]").first();
    const add=card.locator('[data-open=false] button[aria-busy=false]:enabled:not([inert] *)');
    await add.waitFor({timeout:120000});
    const readyMs=Date.now()-start;
    const sku=await card.getAttribute("data-sku");
    assert.notEqual(sku,"EP20-A09");
    await add.tap();
    await page.waitForFunction(sku=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1"))
      .some(line=>line.sku===sku&&line.quantity===1),sku);
    const addedMs=Date.now()-start;
    await page.waitForLoadState("load",{timeout:120000});
    await page.waitForTimeout(1500);
    const entries=[...requests.values()].filter(r=>r.end);
    const bytes={};
    for(const r of entries) bytes[r.kind]=(bytes[r.kind]??0)+r.bytes;
    const stats=await page.evaluate(()=>{
      const photos=[...document.querySelectorAll("[data-shop-grid] > [data-family]")].map(el=>{
        const img=el.querySelector("img"), b=img?.getBoundingClientRect();
        return {sku:el.dataset.sku,top:Math.round(el.getBoundingClientRect().top),src:img?.currentSrc?new URL(img.currentSrc).pathname:undefined,
          original:img?[img.naturalWidth,img.naturalHeight]:undefined,css:b?[Math.round(b.width),Math.round(b.height)]:undefined};
      });
      return {...window.stats,photos,cart:JSON.parse(localStorage.getItem("jojo-usafi.cart.v1"))};
    });
    assert.equal(stats.cart.length,2);
    assert.equal(stats.cart.find(l=>l.sku===sku)?.quantity,1);
    assert.deepEqual(errors,[]);
    const totalKiB=Math.round(Object.values(bytes).reduce((a,b)=>a+b,0)/1024);
    const cls=stats.shifts.reduce((n,s)=>n+s[1],0);
    const blocking=stats.long.reduce((n,[t,d])=>n+(t<readyMs?Math.max(0,d-50):0),0);
    const row={lang,run,textMs,readyMs,addedMs,totalKiB,bytes,cls,blocking,
      photos:stats.photos.filter(p=>p.original?.[0]).length,rsc:entries.filter(r=>r.rsc).length};
    results.push(row);
    console.log(lang,run,readyMs,addedMs,totalKiB,cls,blocking,row.photos);
    const out=name=>new URL(name,import.meta.url);
    if(run===1) writeFileSync(out(phase+"-"+lang+"-network.json"),JSON.stringify({entries,...stats},null,2)+"\n");
    writeFileSync(out(phase+"-runs.json"),JSON.stringify(results,null,2)+"\n");
    await page.close();
  }
} finally { await browser.close(); }
