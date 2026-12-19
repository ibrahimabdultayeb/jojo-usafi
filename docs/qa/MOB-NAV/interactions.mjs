import {chromium} from "playwright";
import assert from "node:assert/strict";
const b=await chromium.launch(),origin="http://127.0.0.3:3001";
async function flow(width,height,lang){
 const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:width===768?2:3,reducedMotion:width===320?"no-preference":"reduce"});
 p.setDefaultTimeout(6500);
 const l=s=>p.locator(s), a=k=>l('[data-qa-anchor="'+k+'"]');
 try{
 await p.route("**/*",async r=>{
  const url=new URL(r.request().url());
  if(![origin,"http://127.0.0.1:54321"].includes(url.origin))return r.abort();
  if(url.pathname.endsWith(".css")){
   const res=await r.fetch();
   const body=(await res.text()).replace(/env\(safe-area-inset-(top|bottom|left|right)(?:,[^)]*)?\)/g,(_,side)=>{
    if(side==="bottom")return "20px";
    if(side==="top")return width===844?"0px":"24px";
    return width===844?"36px":"0px";
   });
   return r.fulfill({response:res,body});
  }
  return r.continue();
 });
 await p.addInitScript(()=>{
  if(!localStorage.getItem("jojo-usafi.cart.v1")) localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify(["EP01-A02","EP05-A03","EP09-A07"].map(sku=>({sku,quantity:2}))));
 });
 await p.goto(origin+(lang==="sw"?"/sw":"/"));
 await l('[role="dialog"] button[lang="'+lang+'"]').tap();
 await a("menu").tap();
 const dialog=l("dialog[open]");
 await l("dialog nav").waitFor();
 await p.waitForTimeout(1350);
 await l("dialog [aria-pressed=false]").tap();
 await p.waitForURL(origin+(lang==="en"?"/sw":"/"));
 await dialog.waitFor();
 await p.waitForTimeout(550);
 const selected=l("dialog [aria-pressed=true]");
 assert(await selected.evaluate(e=>e===document.activeElement));
 await l(".drawer-close").tap();
 await dialog.waitFor({state:"hidden"});
 await l("[data-qa=mobile-dock] button").tap();
 await l(".cart-drawer-items").waitFor();await p.waitForTimeout(1450);
 const checkout=l("dialog a[href$='/checkout']");
 const c=await checkout.boundingBox();
 assert(c.y>=0&&c.y+c.height<=height-19,JSON.stringify(c));
 const list=l(".cart-drawer-items");
 await list.locator("li").last().scrollIntoViewIfNeeded();
 assert.deepEqual(await checkout.boundingBox(),c);
 const quantity=list.locator(".cart-count-feedback").last();
 await list.locator("li").last().locator("button").nth(1).tap();
 assert.equal(await quantity.innerText(),"3");
 await l(".drawer-close").tap();
 await dialog.waitFor({state:"hidden"});
 await (width<768?a("search-toggle"):l("header input")).tap();
 await l("header input").fill("multi");
 await p.setViewportSize({width,height:Math.round(height*.55)});
 await p.waitForTimeout(450);
 const results=l(".search-categories .animated-list");
 await results.waitFor();
 const box=await results.boundingBox();
 assert(box.height>=44 && box.y+box.height<=Math.round(height*.55),JSON.stringify(box));
 assert(!await l("[data-qa=mobile-dock]").isVisible());
 await p.keyboard.press("Escape");
 await p.setViewportSize({width,height});
 await p.waitForTimeout(300);
 assert(await l("[data-qa=mobile-dock]").isVisible());
 console.log("PASS",width,height,lang,"safe insets, language return, quantity, sticky checkout, typed results, Escape");
 }catch(e){console.error(width,lang,e.message.slice(0,340),e.stack.split("\n").find(x=>x.includes("flow")));process.exitCode=1}
 finally{await p.close()}
}
try{for(const lang of ["en","sw"])await Promise.all([[320,458],[390,844],[844,280],[768,914]].map(([w,h])=>flow(w,h,lang)))}finally{await b.close()}
