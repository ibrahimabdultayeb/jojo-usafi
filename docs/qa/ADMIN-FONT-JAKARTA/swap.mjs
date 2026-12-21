import assert from "node:assert/strict";
import { chromium } from "playwright";
import { base, signIn, routes, save, size } from "./views.mjs";
import { inspect } from "./inspect.mjs";

const browser=await chromium.launch(), results=[];
const pages=await routes();
function snapshot() {
  // Measure structural boundaries separately from text widths and collect
  // Chromium's layout-shift entries for *any* visible content, including text.
  const geometry={};
  const selector=".admin-sidebar,.admin-sidebar nav a,.admin-desktop-header,.admin-mobile-header,"+
    ".admin-bottom-nav,main,main h1,main article,main section,main .admin-card,main table,main tr,main [data-admin-width]";
  for(const [i,el] of [...document.querySelectorAll(selector)].entries()){
    const r=el.getBoundingClientRect();
    if(!r.width || !r.height)continue;
    const key=i+" "+el.tagName+"."+String(el.className).split(" ")[0];
    geometry[key]=[r.left,r.top,r.width,r.height];
  }
  return geometry;
}
try {
  const context=await signIn(browser,"owner");
  for(const lang of ["en","sw"]) for(const width of [390,1440,2560]) {
    await Promise.all(["overview","order","customer"].map(async name=>{
      const page=await context.newPage();
      await page.setViewportSize(size(width));
      await page.emulateMedia({reducedMotion:"reduce"});
      let release,requests=0;
      const barrier=new Promise(done=>{release=done;});
      await page.route(/\.woff2(?:\?|$)/,async route=>{
        assert.equal(new URL(route.request().url()).origin,base);
        requests++;
        await barrier;
        await route.continue();
      });
      try {
        await page.goto(base+pages[name]+"?lang="+lang,{waitUntil:"domcontentloaded"});
        await page.locator("[data-sidebar-ready=true] main h1").first().waitFor();
        await page.waitForTimeout(1800);
        assert.equal(requests,1);
        const pending=await page.evaluate(()=>{
          window.shifts=[];
          window.observer=new PerformanceObserver(list=>{
            for(const e of list.getEntries()) window.shifts.push({value:e.value,sources:e.sources.map(s=>({
              tag:s.node?.nodeName,css:s.node?.parentElement?.getAttribute("class")?.slice(0,70),
              x:s.currentRect.left-s.previousRect.left,y:s.currentRect.top-s.previousRect.top,
            }))});
          });
          window.observer.observe({type:"layout-shift"});
          return document.fonts.status==="loading" && !document.fonts.check("500 16px jakarta");
        });
        assert(pending,"Font must still be pending during fallback measurement");
        const initial=await page.evaluate(()=>[...document.fonts].some(f=>f.family==="Jakarta Initial" && f.status==="loaded"));
        assert(initial,"Common glyphs unavailable during delay");
        const before=await page.evaluate(snapshot);
        release();
        const fontLoaded=await page.evaluate(async()=>{
          await document.fonts.ready;
          return [...document.fonts].some(f=>/^jakarta$/i.test(f.family)&&f.status==="loaded");
        });
        assert(fontLoaded,"Jakarta did not load");
        await page.waitForTimeout(500);
        const after=await page.evaluate(snapshot);
        const deltas=Object.entries(before).map(([key,values])=>[key,values.map((v,i)=>(after[key]?.[i]??-9999)-v)])
          .filter(([,d])=>d.some(v=>v!==0));
        const max=Math.max(0,...deltas.flatMap(([,d])=>d.map(Math.abs)));
        const shifts=await page.evaluate(()=>window.shifts);
        const metrics=await page.evaluate(inspect);
        const pills=metrics.issues.filter(x=>x.startsWith("pill "));
        const row={lang,width,name,requests,pending,initial,fontLoaded,boxes:Object.keys(before).length,max,deltas,shifts,
          pills,segments:metrics.segments,edge:metrics.maxEdge};
        console.log(lang,width,name,max,"px",shifts.length,"shifts",metrics.families,metrics.weights,pills.length);
        results.push(row);
      } finally { release(); await page.close(); }
    }));
  }
} finally { await browser.close(); await save("swap.json",results); }
assert.equal(results.length,18);
assert(results.every(r=>r.boxes>0 && r.max<1 && !r.shifts.length && !r.pills.length),"See swap.json");
