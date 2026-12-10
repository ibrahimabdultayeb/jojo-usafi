import {chromium} from "playwright";
import fs from "node:fs";
import {execFileSync} from "node:child_process";
import {guard} from "./safety.mjs";
const phase=process.argv[2]??"before",out="docs/qa/UI-20",browser=await chromium.launch();
const results={phase,commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),axe:"4.11.1",cases:[],complete:false};
const save=()=>fs.writeFileSync(out+"/"+phase+"-axe.json",JSON.stringify(results,null,2));
const routes=[["home","/"],["shop","/shop"],["filtered","/shop?category=laundry-care"],["empty-results","/shop?q=ap06nothingmatches"],["category","/shop?category=personal-care"],["product","/product/multix-multipurpose-detergent-lemon-fresh-5lt"],["cart-empty","/cart"],["cart-filled","/cart"],["drawer","/"],["checkout","/checkout"],["track-invalid","/track-order"],["404","/ap06-does-not-exist"],["language-gate","/"],["contact","/contact"],["delivery","/contact#delivery-areas"],["ordering","/#how-ordering-works"]];
try{
for(const width of [390,1440])for(const locale of ["en","sw"])for(const [name,path] of routes){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block"}),events=[];await guard(context,events);
 await context.addInitScript(({locale,name})=>{
  if(name!=="language-gate")localStorage.setItem("jojo-usafi.locale.v1",locale);
  if(["cart-filled","drawer","checkout"].includes(name))localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A02",quantity:1}]));
 },{locale,name});
 const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const response=await page.goto("http://localhost:3015"+(locale==="sw"?"/sw"+(path==="/"? "":path):path),{waitUntil:"load"});await page.waitForTimeout(900);
 if(name==="drawer"){await page.locator('[data-qa-anchor="cart"]').click();await page.getByRole("dialog").waitFor();await page.waitForTimeout(400);}
 if(name==="track-invalid"){await page.locator('[name="orderNumber"]').fill("AP06-INVALID");await page.locator('[name="phone"]').fill("1");await page.locator('main button[type="submit"]').click();await page.getByRole("alert").waitFor();}
 await page.addScriptTag({path:"tmp/ap06-tools/node_modules/axe-core/axe.min.js"});
 const axe=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});return {violations:r.violations,incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),passes:r.passes.map(v=>v.id)};});
 const inventory=await page.evaluate(()=>({
  controls:[...document.querySelectorAll('a[href],button,input:not([type="hidden"]),textarea,[role="combobox"],[role="radio"]')].filter(e=>e.getClientRects().length&&!e.closest("[inert]")).map(e=>{const r=e.getBoundingClientRect();return {tag:e.tagName,role:e.getAttribute("role"),name:e.getAttribute("aria-label")||e.getAttribute("name")||e.textContent?.trim().slice(0,100),id:e.id,href:e.getAttribute("href"),width:r.width,height:r.height,disabled:e.disabled,tabIndex:e.tabIndex};}),
  live:[...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')].map(e=>({role:e.getAttribute("role"),live:e.getAttribute("aria-live"),atomic:e.getAttribute("aria-atomic"),text:e.textContent?.trim().slice(0,200)})),
  headings:[...document.querySelectorAll("h1,h2,h3")].map(e=>({tag:e.tagName,text:e.textContent?.trim()}))
 }));
 const cdp=await context.newCDPSession(page);const ax=await cdp.send("Accessibility.getFullAXTree");const tree=ax.nodes.filter(n=>!n.ignored).map(n=>({role:n.role?.value,name:n.name?.value,properties:n.properties?.filter(p=>["live","atomic","invalid","required","expanded","focused","modal"].includes(p.name))}));
 const row={width,locale,name,path,status:response.status(),violations:axe.violations,incomplete:axe.incomplete,passes:axe.passes,inventory,tree,events,errors};results.cases.push(row);save();console.log(phase,width,locale,name,axe.violations.map(v=>v.id).join(",")||"PASS");
 await context.close();
}
results.complete=true;save();
}finally{await browser.close();}
