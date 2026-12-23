import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

// Repeat the December 22 phone audit. Stop the clock only on a working
// control and verify the tap actually changes the quantity in this browser.
const base = "http://127.0.0.1:3404";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const browser = await chromium.launch();
const results = {};
try {
  for (const lang of ["en","sw"]) {
    const page = await browser.newPage({
      viewport: { width:360, height:640 }, deviceScaleFactor:2, isMobile:true, hasTouch:true,
      locale:"en-GB", timezoneId:"Africa/Dar_es_Salaam", serviceWorkers:"block",
      userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    });
    await page.route("**/*",r=>[base,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
    await page.addInitScript(lang=>{
      localStorage.setItem("jojo-usafi.locale.v1",lang);
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP20-A09",quantity:1}]));
    },lang);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000});
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
    const bytes = {document:0,script:0,stylesheet:0,image:0,font:0,fetch:0,other:0};
    const types = {};
    cdp.on("Network.responseReceived",e=>{types[e.requestId]=e.type.toLowerCase();});
    cdp.on("Network.loadingFinished",e=>{
      const t=types[e.requestId];
      bytes[t in bytes?t:t==="xhr"?"fetch":"other"]+=e.encodedDataLength;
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
    await add.tap();
    await page.waitForFunction(sku=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1"))
      .some(line=>line.sku===sku&&line.quantity===1),sku);
    const addedMs=Date.now()-start;
    await page.waitForLoadState("load",{timeout:120000});
    await page.waitForTimeout(1500);
    results[lang]={textMs,readyMs,addedMs,bytes,totalKiB:Math.round(Object.values(bytes).reduce((a,b)=>a+b,0)/1024)};
    console.log(lang,results[lang]);
    await page.close();
  }
  writeFileSync(new URL("speed.json",import.meta.url), JSON.stringify(results,null,2)+"\n");
} finally {await browser.close();}
