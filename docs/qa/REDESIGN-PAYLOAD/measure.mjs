import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";

export const origin = "http://127.0.0.1:3405";
export const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
export const key = "jojo-usafi.cart.v1";
export const routes = {shop:"/shop",home:"/",product:"/product/ozone-liquid-laundry-detergent-white-breeze-1500ml",cart:"/cart",checkout:"/checkout"};
export const path = (lang,route) => origin + (lang==="sw" ? "/sw" + (route==="/"?"":route) : route);
export const sample = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");
export const cart = n => sample.slice(0,n).map(sku=>({sku,quantity:1}));
export async function phone(browser,lang,n) {
  const context = await browser.newContext({
    viewport:{width:360,height:640}, deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:"block",
    locale:"en-GB",timezoneId:"Africa/Dar_es_Salaam",
    userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  });
  await context.route("**/*", r=>[origin,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
  await context.addInitScript(([lang,key,lines])=>{
    if(!sessionStorage.getItem("__seed")){
      localStorage.setItem(key,JSON.stringify(lines));
      localStorage.setItem("jojo-usafi.locale.v1",lang);
      sessionStorage.setItem("__seed","1");
    }
  },[lang,key,cart(n)]);
  const p=await context.newPage();
  p.setDefaultTimeout(45000);
  p.on("pageerror",e=>{console.error("Page error",e.message.slice(0,160));process.exitCode=1});
  return p;
}

const selectors = {
  shop:'[data-shop-grid]:not([inert] *) > [data-family] [data-open=false] > button[aria-busy=false]:enabled',
  home:'.showroom-shelf-card [data-open=false] > button[aria-busy=false]:enabled',
  product:'.pdp-add-row > button[aria-busy=false]:enabled',
  cart:'[data-checkout-bar] a, main a[href$="/checkout"]',
  checkout:'[data-checkout-bar] button:enabled',
};
const phase=process.argv[2];
async function run(browser,lang,n,name) {
  const page=await phone(browser,lang,n);
  try {
    const url=path(lang,routes[name]);
    const rsc=await fetch(url,{headers:{RSC:"1"},redirect:"error"});
    assert.equal(rsc.status,200);
    assert.match(rsc.headers.get("content-type"),/text\/x-component/);
    const payload=await rsc.text();
    const skuCount=new Set([...payload.matchAll(/"sku":"([^"]+)"/g)].map(m=>m[1])).size;
    const cdp=await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000});
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    const types=new Map();
    const bytes={document:0,script:0,other:0};
    cdp.on("Network.responseReceived",e=>types.set(e.requestId,e.type.toLowerCase()));
    cdp.on("Network.loadingFinished",e=>{const t=types.get(e.requestId);bytes[t in bytes?t:"other"]+=e.encodedDataLength});
    const start=Date.now();
    const response=await page.goto(url,{waitUntil:"commit",timeout:90000});
    assert.equal(response.status(),200);
    await page.waitForSelector("h1");
    const textMs=Date.now()-start;
    const add=["shop","product","home"].includes(name);
    const control=await page.waitForSelector(n||add?selectors[name]:'main .storefront-action[href$="/shop"]');
    const readyMs=Date.now()-start;
    if(add) {
      // Invoke the real hydrated handler in place without scrolling in lazy images.
      await control.evaluate(el=>el.click());
      await page.waitForFunction(([k,n])=>JSON.parse(localStorage.getItem(k)).reduce((a,l)=>a+l.quantity,0)===n+1,[key,n]);
    } else {
      assert.ok(await control.isEnabled());
    }
    const actionMs=Date.now()-start;
    await page.waitForLoadState("load");
    await page.waitForTimeout(1500);
    const result={name,lang,lines:n,html:(await response.body()).length,rsc:Buffer.byteLength(payload),skuCount,
      htmlWire:bytes.document,jsWire:bytes.script,totalWire:bytes.document+bytes.script+bytes.other,textMs,readyMs,actionMs};
    assert.ok(result.jsWire>0);
    console.log("PASS",JSON.stringify(result));
    return result;
  } finally {await page.context().close()}
}

if(["before","after"].includes(phase)) {
  const results=[];
  const out=new URL(phase+".json",import.meta.url);
  const browser=await chromium.launch();
  try {
    for (const n of [1,0,20]) for (const lang of ["en","sw"]) for(const name of Object.keys(routes)) {
      if(process.argv[3] && ![lang,n,name].join("-").includes(process.argv[3])) continue;
      try {
        results.push(await run(browser,lang,n,name));
        fs.writeFileSync(out,JSON.stringify(results,null,2)+"\n");
      } catch(e){console.error("FAIL",lang,n,name,e);process.exitCode=1}
    }
  } finally {await browser.close()}
}
