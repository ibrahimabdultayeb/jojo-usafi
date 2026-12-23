import {chromium} from "playwright";
import assert from "node:assert/strict";
const db="http://127.0.0.1:54321",base="http://127.0.0.1:3404";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
const browser=await chromium.launch();
try {
for(const lang of ["en","sw"]){
 const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,reducedMotion:lang==="en"?"reduce":"no-preference",serviceWorkers:"block"});
 await page.addInitScript(lang=>localStorage.setItem("jojo-usafi.locale.v1",lang),lang);
 let delay=false;
 await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(![base,db].includes(url.origin)) return route.abort();
   if(delay && url.searchParams.has("_rsc") && url.pathname.endsWith("/shop"))
     await new Promise(r=>setTimeout(r,520));
   return route.continue();
 });
 await page.goto(base+(lang==="sw"?"/sw":"")+"/shop");
 const cards=page.locator("[data-shop-grid]:not([inert] *) > [data-family]");
 await cards.nth(18).waitFor({state:"visible"});
 await page.waitForTimeout(650);
 const id=await cards.nth(18).getAttribute("data-family");
 const item=page.locator('[data-shop-grid]:not([inert] *) > [data-family="'+id+'"]');
 await item.evaluate(el=>scrollBy({top:el.getBoundingClientRect().top-212,behavior:"instant"}));
 await page.waitForTimeout(550);
 delay=true;
 await page.setViewportSize({width:768,height:1024});
 await page.waitForURL(/page=2/,{timeout:5000});
 await page.waitForTimeout(900);
 const rect=await item.boundingBox();
 console.log(lang, "delayed rotation", rect);
 assert.ok(rect && rect.y+rect.height>130 && rect.y<954,"Lost the family after a delayed page change");
 await page.close();
}
} finally {await browser.close();}
