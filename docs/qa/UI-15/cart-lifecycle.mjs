// Read-only: no forms; all non-GET requests are blocked. Test the real cart button.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const staging=process.argv.includes("--staging");
const base=staging?"https://jojo-usafi-git-release-storefront-staging-mushus.vercel.app":"http://localhost:3015";
const browser=await chromium.launch();
const evidence={base,staging,rows:[],errors:[],skipped:null};
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.addInitScript(()=>{localStorage.setItem("jojo-usafi.locale.v1","en");sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");});
  await context.route("**/*",route=>route.request().method()==="GET"?route.continue():route.abort());
  const page=await context.newPage();
  page.on("pageerror",error=>evidence.errors.push(error.message.slice(0,500)));
  const response=await page.goto(base,{waitUntil:"domcontentloaded"});
  const url=new URL(page.url());
  if(url.hostname!==new URL(base).hostname || [401,403].includes(response.status()) || /Vercel|Authentication Required|Log in/i.test(await page.title())){
   evidence.skipped={reason:"deployment protection or sign-in required",status:response.status(),host:url.hostname,title:await page.title()};
   await context.close();break;
  }
  const cart=page.locator('[data-qa-anchor=cart]');
  await cart.waitFor();
  await page.keyboard.press("Escape");
  async function sample(scenario){
   await page.waitForTimeout(3100);
   const observed=await cart.evaluate(el=>({
    tag:el.tagName,href:el.getAttribute("href"),busy:el.getAttribute("aria-busy"),
    loaders:el.querySelectorAll(".lattice-loader,.action-spinner,.link-status-indicator,[role=status]").length,
    running:el.getAnimations({subtree:true}).filter(a=>a.playState==="running").map(a=>({name:a.animationName??"web-animation",iterations:a.effect?.getTiming().iterations==="Infinity"?"infinite":String(a.effect?.getTiming().iterations)}))
   }));
   const row={width,scenario,path:new URL(page.url()).pathname,...observed};
   evidence.rows.push(row);
   assert.equal(observed.loaders,0,JSON.stringify(row));assert.equal(observed.running.length,0,JSON.stringify(row));
  }
  await sample("home settled");
  await cart.click();await sample("cart click from home");
  await page.keyboard.press("Escape");
  await page.goto(base+"/cart");await sample("cart route settled");
  await cart.click();await sample("cart click while already on /cart");
  await page.keyboard.press("Escape");
  await page.goBack();await sample("back to home");
  await page.goForward();await sample("forward to /cart");
  // A persisted pageshow is the browser event responsible for bfcache restoration.
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
  await sample("persisted pageshow");
  await context.close();
 }
 if(!evidence.skipped){assert.equal(evidence.rows.length,14);assert.deepEqual(evidence.errors,[]);}
 console.log(evidence.skipped?"SKIP protected staging":`PASS ${evidence.rows.length} cart lifecycle cases`);
}finally{
 await browser.close();
 fs.writeFileSync("docs/qa/UI-15/"+(staging?"staging-cart":"local-cart")+"-results.json",JSON.stringify(evidence,null,2)+"\n");
}
