// Read-only production-browser checks; simulated badges are browser DOM only.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import net from "node:net";
import vm from "node:vm";
import {spawn} from "node:child_process";
import {chromium} from "playwright";
const mode=process.argv[2]??"badges";
const source=await fs.readFile("docs/qa/UX-02/capture.mjs","utf8");
const extra=await fs.readFile("docs/qa/UX-02/capture-extra.mjs","utf8");
function extract(text,name,next){
  const start=text.indexOf("const "+name+" = ") + ("const "+name+" = ").length;
  return vm.runInNewContext("("+text.slice(start,text.indexOf("const "+next+" =",start)).trim().replace(/;$/,"")+")");
}
const simulate=extract(source,"simulateBadges","kitchen");
const tiles=extract(extra,"tiles","drawer");
const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p));});});
const base="http://localhost:"+port;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(port)],{windowsHide:true,stdio:"ignore"});
const stopped=new Promise(resolve=>server.once("exit",resolve));
let browser;
const result={base,mode,at:new Date().toISOString(),cases:[]};
try {
  for(let i=0;i<100;i++){try{await fetch(base+"/robots.txt");break;}catch{await new Promise(r=>setTimeout(r,200));}}
  await fs.writeFile("tmp/UI-09/url.txt",base);
  browser=await chromium.launch();
  for(const locale of ["en","sw"]) for(const width of (mode==="badges"?[390,430,768]:mode==="tiles"?[390,430,768,1440]:[390,430])){
    const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:process.env.UI09_MOTION??"reduce"});
    await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
    const page=await context.newPage(); const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const prefix=locale==="sw"?"/sw":"";
    await page.route("**/*",route=>route.request().method()==="GET"?route.continue():route.abort());
    if(mode==="badges"){
      await page.goto(base+prefix+"/shop");await page.locator("main article").first().waitFor();
      const simulation=await simulate(page,locale==="en"?{soldOut:"Sold out",featured:"Featured"}:{soldOut:"Imeisha",featured:"Imechaguliwa"});
      assert.ok(simulation);
      const pills=await page.locator("[data-ux02-sim]").evaluate(card=>{
        const edge=card.getBoundingClientRect();
        return [...card.querySelectorAll(":scope > .pointer-events-none > span")].map(p=>{
          const b=p.getBoundingClientRect();const range=document.createRange();range.selectNodeContents(p);
          return {text:p.textContent,lines:new Set([...range.getClientRects()].map(r=>r.top)).size,height:b.height,left:b.left,right:b.right,top:b.top,bottom:b.bottom,rightInset:edge.right-b.right,leftInset:b.left-edge.left};
        });
      });
      for(const p of pills){assert.equal(p.lines,1);assert.ok(p.height<=23);assert.ok(p.rightInset>=12);assert.ok(p.leftInset>=12);}
      assert.ok(pills[0].right<=pills[1].left || pills[1].right<=pills[0].left || pills[0].bottom<=pills[1].top || pills[1].bottom<=pills[0].top); result.cases.push({locale,width,simulation,pills,errors});
    } else if(mode==="tiles"){
      await page.goto(base+prefix+"/");await page.waitForLoadState("networkidle");await page.locator("#shop-by-need").scrollIntoViewIfNeeded();
      await page.evaluate(()=>document.fonts.ready);
      const boxes=await tiles(page); if(width===390) await page.locator("#shop-by-need").screenshot({path:"docs/qa/UI-09/img/"+locale+"-390-home-needs.jpg",type:"jpeg",quality:72});
      const geometry=await page.locator(".showroom-need-tile").evaluateAll(items=>items.map(tile=>({text:tile.querySelector("h3").textContent,copy:tile.querySelector(".showroom-tile-copy").getBoundingClientRect().toJSON(),art:tile.querySelector(".showroom-tile-art").getBoundingClientRect().toJSON(),images:[...tile.querySelectorAll("img")].map(img=>img.getBoundingClientRect().toJSON())}))); result.cases.push({locale,width,tiles:boxes,geometry,errors});
    } else {
      // Every filter destination, preserving the original order.
      await page.goto(base+prefix+"/shop");
      const choices=["category:housekeeping","category:laundry-care","category:personal-care","category:vehicle-care","category:washroom-and-surface-care","need:kitchen","brand:multix"];
      for(let i=0;i<choices.length;i++){
        const params=choices[i].replace(":","="); errors.length=0;
        await page.goto(base+prefix+"/shop?"+params);
        await page.waitForFunction(()=>document.querySelectorAll(".filter-tabs-scroll").length===1);
        const box=await page.locator(".filter-tabs-scroll").evaluate(strip=>{
          const active=strip.querySelector("[aria-checked=true]");const a=active.getBoundingClientRect(),s=strip.getBoundingClientRect();
          return {text:active.textContent,left:a.left,right:a.right,stripLeft:s.left,stripRight:s.right,scrollLeft:strip.scrollLeft,pageY:scrollY};
        });
        await page.waitForLoadState("networkidle"); result.cases.push({locale,width,params,...box,errors:[...errors]});
      }
    }
    await context.close();
  }
  await fs.writeFile("docs/qa/UI-09/"+mode+".json",JSON.stringify(result,null,2)+"\n");
  if(mode==="tiles") for(const row of result.cases) for(const tile of row.tiles) for(const part of ["eyebrow","heading","brands","cta"]) assert.equal(tile[part]?.overlapsImageBox,null,JSON.stringify({locale:row.locale,width:row.width,tile,part}));
  if(mode==="tabs") for(const row of result.cases){assert.ok(row.left>=row.stripLeft && row.right<=row.stripRight,JSON.stringify(row));assert.equal(row.pageY,0);}
  for(const row of result.cases)assert.deepEqual(row.errors,[]);
  console.log(mode+": PASS "+result.cases.length+" cases");
} finally {await browser?.close();server.kill();await stopped;console.log("Server stopped.");}
