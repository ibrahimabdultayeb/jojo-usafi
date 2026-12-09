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
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",req=>assert.equal(new URL(req.url()).hostname,"localhost"));
  for(const fixture of manifest) for(const size of ["thumb","card","detail"]) {
   const url="http://localhost:3004/?file="+fixture.name+"&size="+size;
   const samples=[];
   let info,dimensions;
   await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
   for(let repeat=0;repeat<5;repeat++) {
    const responsePromise=page.waitForResponse(r=>r.request().resourceType()==="image");
    await page.goto(url,{waitUntil:"load"});
    const response=await responsePromise;
    assert.equal(response.status(),200);
    const metadata=await sharp(await response.body()).metadata();
    dimensions=[metadata.width,metadata.height];
    await page.locator("img").evaluate(img=>img.decode());
    info=await page.locator("img").evaluate(img=>{
     const rect=img.getBoundingClientRect();
     const timing=performance.getEntriesByName(img.currentSrc).at(-1);
     return {requestedURL:img.currentSrc,natural:[img.naturalWidth,img.naturalHeight],rendered:[rect.width,rect.height],sizes:img.sizes,srcset:img.srcset,transferBytes:timing.transferSize,bodyBytes:timing.encodedBodySize,actualViewport:innerWidth,actualDpr:devicePixelRatio};
    });
    assert.equal(info.actualViewport,viewport); assert.equal(info.actualDpr,dpr);
    assert.equal(Boolean(info.srcset),phase==="after");
    samples.push(info.transferBytes);
   }
   await cdp.send("Network.setCacheDisabled",{cacheDisabled:false});
   await page.goto(url,{waitUntil:"load"});
   await page.goto(url,{waitUntil:"load"});
   const warm=await page.locator("img").evaluate(img=>performance.getEntriesByName(img.currentSrc).at(-1).transferSize);
   rows.push({file:fixture.name,context:size,viewport,dpr,original:[fixture.width,fixture.height],delivered:dimensions,...info,transferBytes:samples.sort((a,b)=>a-b)[2],range:[Math.min(...samples),Math.max(...samples)],warmTransferBytes:warm});
   if(fixture.name==="landscape-4000.jpeg" && size==="detail" && viewport===1440 && dpr===1) await page.locator(".frame").screenshot({path:"docs/qa/AP-02/"+phase+"-detail.png"});
  }
  assert.deepEqual(errors,[]);
  console.log(phase+" "+viewport+" DPR "+dpr+" complete");
  await context.close();
 }
 await writeFile("docs/qa/AP-02/"+phase+".json",JSON.stringify({browser:browser.version(),phase,repetitions:5,rows},null,2)+"\n");
 const heading="\n## "+phase+" — "+rows.length+" combinations\n\n";
 const table="| Asset | Context | CSS viewport / DPR | Rendered CSS | Delivered pixels | Body bytes | Transfer median [range] | Warm transfer | Selected URL |\n|---|---|---|---|---|---|---|---|---|\n"+rows.map(r=>"| "+[r.file,r.context,r.viewport+" / "+r.dpr,r.rendered.join(" x "),r.delivered.join(" x "),r.bodyBytes,r.transferBytes+" ["+r.range.join(", ")+"]",r.warmTransferBytes,r.requestedURL.replace("http://localhost:3004","")].join(" | ")+" |").join("\n")+"\n";
 await writeFile("docs/qa/AP-02/"+phase+"-table.md",heading+table);
 console.log("PASS "+rows.length+" cases; exact sizes/srcset in "+phase+".json");
} finally {await browser.close();}
