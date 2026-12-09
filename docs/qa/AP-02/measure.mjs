import { chromium } from "playwright";
import sharp from "sharp";
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
const phase=process.argv[2];
assert.ok(["before","after"].includes(phase),"Use before or after");
const manifest=JSON.parse(await readFile("docs/qa/AP-02/fixtures/manifest.json","utf8"));
const browser=await chromium.launch();
const rows=[];
try {
 for(const viewport of [390,1440,3440]) for(const dpr of [1,2]) {
  const context=await browser.newContext({viewport:{width:viewport,height:1000},deviceScaleFactor:dpr});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",req=>assert.equal(new URL(req.url()).hostname,"localhost"));
  for(const fixture of manifest) for(const size of ["thumb","card","detail"]) {
   const url="http://localhost:3004/?file="+fixture.name+"&size="+size;
   const responsePromise=page.waitForResponse(r=>r.request().resourceType()==="image");
   responsePromise.catch(()=>{});
   await page.goto(url,{waitUntil:"load"});
   const response=await responsePromise;
   assert.equal(response.status(),200);
   const metadata=await sharp(await response.body()).metadata();
   await page.locator("img").evaluate(img=>img.decode());
   const info=await page.locator("img").evaluate(img=>{
    const rect=img.getBoundingClientRect();
    return {requestedURL:img.currentSrc,natural:[img.naturalWidth,img.naturalHeight],rendered:[rect.width,rect.height],sizes:img.sizes,srcset:img.srcset,actualViewport:innerWidth,actualDpr:devicePixelRatio};
   });
   assert.equal(info.actualViewport,viewport); assert.equal(info.actualDpr,dpr);
   assert.equal(Boolean(info.srcset),phase==="after");
   const accept=(await response.request().allHeaders()).accept;
   // Five cold transfers of the browser-selected URL with identical Accept headers.
   const samples=await page.evaluate(async ({url,accept})=>{
    const samples=[];
    for(let i=0;i<5;i++){
     const response=await fetch(url,{cache:"reload",headers:{Accept:accept}});
     if(!response.ok) throw new Error("Image transfer failed "+response.status);
     const bytes=(await response.arrayBuffer()).byteLength;
     const timing=performance.getEntriesByName(url).at(-1);
     samples.push({bytes,transfer:timing.transferSize,body:timing.encodedBodySize});
    }
    return samples;
   },{url:info.requestedURL,accept});
   await cdp.send("Network.setCacheDisabled",{cacheDisabled:false});
   const warm=await page.evaluate(async ({url,accept})=>{
    for(let i=0;i<2;i++) {const r=await fetch(url,{headers:{Accept:accept}});await r.arrayBuffer();}
    return performance.getEntriesByName(url).at(-1).transferSize;
   },{url:info.requestedURL,accept});
   await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
   assert.ok(samples.every(s=>s.bytes===samples[0].bytes));
   const transfers=samples.map(s=>s.transfer).sort((a,b)=>a-b);
   rows.push({file:fixture.name,context:size,viewport,dpr,original:[fixture.width,fixture.height],delivered:[metadata.width,metadata.height],...info,bodyBytes:samples[0].bytes,transferBytes:transfers[2],range:[transfers[0],transfers[4]],warmTransferBytes:warm});
   if(fixture.name==="landscape-4000.jpeg" && size==="detail" && viewport===1440 && dpr===1) await page.locator(".frame").screenshot({path:"docs/qa/AP-02/"+phase+"-detail.png"});
  }
  assert.deepEqual(errors,[]);
  console.log(phase+" "+viewport+" DPR "+dpr+" complete");
  await context.close();
 }
 await writeFile("docs/qa/AP-02/"+phase+".json",JSON.stringify({browser:browser.version(),phase,repetitions:5,rows},null,2)+"\n");
 console.log("PASS "+rows.length+" cases; exact sizes/srcset in "+phase+".json");
} finally {await browser.close();}
