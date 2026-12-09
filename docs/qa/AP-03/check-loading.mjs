import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright";
export async function checkLoading(base, slug) {
  const browser=await chromium.launch({headless:true});
  const results=[];
  try {
    for(const locale of ["en","sw"]) {
      const prefix=locale==="sw"?"/sw":"";
      const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
      await context.addInitScript(locale=>{
        localStorage.setItem("jojo-usafi.locale.v1",locale);
        sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
      },locale);
      const page=await context.newPage();
      const errors=[];page.on("pageerror",error=>errors.push(error.message));
      let release;
      let held;
      const gate=new Promise(resolve=>{release=resolve;});
      const requested=new Promise(resolve=>{held=resolve;});
      await page.route("**/*",async route=>{
        const request=route.request();
        // No actions or other mutations in this browser check.
        if(request.method()!=="GET"){await route.abort();return;}
        if(request.headers()["next-router-prefetch"]){await route.abort();return;}
        if(request.url().includes(prefix+"/product/"+slug) && request.headers().rsc){
          held();await gate;
        }
        await route.continue();
      });
      await page.goto(base+prefix+"/shop");
      const link=page.locator('a.loading-link:not([aria-hidden])[href="'+prefix+'/product/'+slug+'"]').first();
      await link.waitFor();
      await link.click();
      await Promise.race([requested,new Promise((_,reject)=>setTimeout(()=>reject(Error("Navigation request missing")),10000))]);
      await link.locator(".link-status-indicator").waitFor();
      assert.match(await link.locator('[role="status"]').innerText(),locale==="en"?/Loading/:/Inapakia/);
      assert.equal(await page.locator("#main .loading-skeleton").count(),0);
      assert.equal(new URL(page.url()).pathname,prefix+"/shop","previous page stays visible during product navigation");
      release();
      await page.waitForURL(base+prefix+"/product/"+slug);
      await page.locator('script[type="application/ld+json"]').waitFor({state:"attached"});
      assert.deepEqual(errors,[]);
      results.push(locale+": cold product navigation has localized live-status spinner; previous shop remains until product arrives; no product page skeleton.");
      await context.close();
    }


    // Inspect the initial streamed fallback before hydration replaces it.
    // JavaScript disabled deliberately; no page delays or mutations are injected.
    for(const locale of ["en","sw"]) for(const target of ["","shop","cart","checkout"]) {
      const prefix=locale==="sw"?"/sw":"";
      const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
      const page=await context.newPage();
      const response=await page.goto(base+prefix+(target?"/"+target:locale==="sw"?"":"/"));
      assert.equal(response.status(),200);
      const loader=page.locator('#main [aria-busy="true"]');
      await loader.waitFor();
      assert.equal(await loader.locator(".loading-skeleton").count(),4);
      assert.match(await loader.innerText(),locale==="en"?/Loading/:/Inapakia/);
      results.push(locale+" "+(target||"home")+": initial streamed PageLoading visible before hydration, with localized label and four skeletons.");
      await context.close();
    }
  } finally {await browser.close();}
  await fs.writeFile("docs/qa/AP-03/route-loading.txt",results.join("\n")+"\n");
  console.log(results.join("\n"));
}