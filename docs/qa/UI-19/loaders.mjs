import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch(),results=[];
try{
for(const locale of ["en","sw"])for(const width of [390,1440]){
const context=await browser.newContext({viewport:{width,height:900}});
await context.addInitScript(l=>{localStorage.setItem("jojo-usafi.locale.v1",l);sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");},locale);
let holdRsc=false;
await context.route("**/*",async r=>{
 if(r.request().method()!=="GET"){await new Promise(done=>setTimeout(done,1800));return r.abort();}
 if(holdRsc&&r.request().headers().rsc==="1")await new Promise(done=>setTimeout(done,1800));
 return r.continue();
});
const page=await context.newPage(),base="http://localhost:3015"+(locale==="sw"?"/sw":"");
async function measure(name,button){
await button.locator(".lattice-loader").waitFor();
const m=await button.evaluate(el=>{const b=el.getBoundingClientRect(),g=el.querySelector(".lattice-loader__grid").getBoundingClientRect();return {dx:Math.abs(b.x+b.width/2-g.x-g.width/2),dy:Math.abs(b.y+b.height/2-g.y-g.height/2),disabled:el.disabled};});
assert.ok(m.dx<=2&&m.dy<=2&&m.disabled,JSON.stringify(m));results.push({name,locale,width,...m});
}
await page.goto(base+"/shop");
await page.locator('button[aria-label^="Add "],button[aria-label^="Weka "]').first().click();
holdRsc=true;
const sort=page.getByRole("combobox").first();await sort.click();await page.getByRole("option").nth(1).click();await measure("sort",sort);
await page.waitForFunction(()=>!document.querySelector('[role=combobox][aria-busy=true]'));
holdRsc=false;
await page.goto(base+"/checkout");
await measure("checkout continue (quote only; never submitted)",page.locator('main button[type=submit]'));
await page.goto(base+"/track-order");
await page.locator('main [name=orderNumber]').fill("JOJO-20990101-FFFF");
await page.locator('main [name=phone]').fill("0712345678");
const track=page.locator('main button[type=submit]');await track.click();await measure("track submit (request aborted)",track);
await context.close();
}
console.log(JSON.stringify(results));
}finally{await browser.close();fs.writeFileSync("docs/qa/UI-19/loaders.json",JSON.stringify(results,null,2));}
