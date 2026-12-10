import {chromium} from "playwright";
import fs from "node:fs";
import {guard} from "./safety.mjs";
const phase=process.argv[2]??"before",browser=await chromium.launch(),result={phase,runs:[],complete:false};
const save=()=>fs.writeFileSync("docs/qa/UI-20/"+phase+"-keyboard.json",JSON.stringify(result,null,2));
try{for(const width of [390,1440])for(const locale of ["en","sw"]){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block"}),events=[];await guard(context,events);
 await context.addInitScript(()=>{
  window.ap06live=[];
  new MutationObserver(records=>{const seen=new Set();for(const m of records){const e=m.target.nodeType===1?m.target:m.target.parentElement;const region=e?.closest('[aria-live],[role="status"],[role="alert"]');if(region&&!seen.has(region)){seen.add(region);window.ap06live.push({time:performance.now(),role:region.getAttribute("role"),text:region.textContent?.trim().slice(0,180)});}}}).observe(document,{childList:true,subtree:true,characterData:true});
 });
 const page=await context.newPage(),row={width,locale,steps:[],events,failures:[],tabOrder:[]};result.runs.push(row);save();
 const prefix=locale==="sw"?"/sw":"";
 async function focusState(){return page.evaluate(()=>{const e=document.activeElement,s=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,id:e.id,name:e.getAttribute("aria-label")||e.textContent?.trim().slice(0,90),focusVisible:e.matches(":focus-visible"),outline:s.outlineStyle,outlineWidth:s.outlineWidth,shadow:s.boxShadow,border:s.borderColor,width:r.width,height:r.height,visible:r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};});}
 async function tabTo(locator){await locator.waitFor({state:"visible",timeout:10000});for(let i=0;i<500;i++){if(await locator.count()&&await locator.evaluate(e=>e===document.activeElement))return;await page.keyboard.press("Tab");row.tabOrder.push(await focusState());}throw Error("Keyboard target unreachable");}
 async function step(name,fn){try{await fn();await page.waitForTimeout(160);if((await focusState()).tag==="BODY")throw Error("Focus lost to BODY");row.steps.push({name,pass:true,focus:await focusState(),live:await page.evaluate(()=>window.ap06live.splice(0))});}catch(e){row.failures.push({name,error:e.message.slice(0,350)});row.steps.push({name,pass:false,focus:await focusState().catch(()=>null)});}save();}
 await page.goto("http://localhost:3015"+prefix+(locale==="en"?"/":""),{waitUntil:"load"});
 await page.getByRole("dialog").waitFor();
 await step("gate trap",async()=>{for(let i=0;i<5;i++){await page.keyboard.press(i%2?"Tab":"Shift+Tab");if(!await page.getByRole("dialog").evaluate(e=>e.contains(document.activeElement)))throw Error("Focus escaped gate");}});
 await step("choose language with Space",async()=>{await tabTo(page.locator('[role=dialog] button[lang="'+locale+'"]'));await page.keyboard.press("Space");await page.getByRole("dialog").waitFor({state:"hidden"});});
 await step("skip link",async()=>{await tabTo(page.locator('a[href="#main"]'));await page.keyboard.press("Enter");if(!await page.evaluate(()=>document.activeElement?.id==="main"||document.activeElement?.closest("main")))throw Error("Skip link missed main");});
 await step("home to shop",async()=>{await tabTo(page.locator('main a[href="'+prefix+'/shop"]').first());await page.keyboard.press("Enter");await page.waitForURL("**/shop");});
 await step("filter with arrows and Space",async()=>{await tabTo(page.locator('[data-qa-anchor="shop-filters"] [role="radio"][tabindex="0"]'));await page.keyboard.press("ArrowRight");await page.keyboard.press("Space");await page.waitForTimeout(900);if(!page.url().includes("category=")&&!page.url().includes("need="))throw Error("Filter did not change");});
 await step("sort Enter ArrowDown Enter",async()=>{await tabTo(page.locator('#sort'));await page.keyboard.press("Enter");await page.getByRole("listbox").waitFor();await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter");await page.waitForTimeout(800);if(!page.url().includes("sort="))throw Error("Sort did not change");});
 await step("sort Escape returns focus",async()=>{await tabTo(page.locator('#sort'));await page.keyboard.press("Space");await page.keyboard.press("Escape");if(!await page.locator('#sort').evaluate(e=>e===document.activeElement))throw Error("Lost sort focus");});
 await step("product link Enter",async()=>{const product=page.locator('main article:has(button:not([disabled])) a.product-card-title-link').first();await tabTo(product);await page.keyboard.press("Enter");await page.waitForURL("**/product/**");});
 await step("add to cart Space",async()=>{await tabTo(page.locator('main button.instant-action').first());await page.keyboard.press("Space");await page.waitForTimeout(250);const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")??"[]"));if(!stored.length)throw Error("Cart did not update");});
 await step("open drawer Enter",async()=>{await tabTo(page.locator('[data-qa-anchor="cart"]'));await page.keyboard.press("Enter");await page.getByRole("dialog").waitFor();});
 await step("drawer quantity Space",async()=>{await tabTo(page.getByRole("dialog").locator("li button").nth(1));await page.keyboard.press("Space");await page.waitForTimeout(150);const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")??"[]"));if(stored[0]?.quantity!==2)throw Error("Quantity did not increment");});
 await step("drawer trap and Escape return",async()=>{for(let i=0;i<12;i++){await page.keyboard.press("Tab");if(!await page.getByRole("dialog").evaluate(e=>e.contains(document.activeElement)))throw Error("Focus escaped drawer");}await page.keyboard.press("Escape");await page.getByRole("dialog").waitFor({state:"hidden"});if(!await page.locator('[data-qa-anchor="cart"]').evaluate(e=>e===document.activeElement))throw Error("Drawer did not return focus");});
 await step("drawer to checkout",async()=>{await tabTo(page.locator('[data-qa-anchor="cart"]'));await page.keyboard.press("Space");await page.getByRole("dialog").waitFor();await tabTo(page.getByRole("dialog").locator('a[href="'+prefix+'/checkout"]'));await page.keyboard.press("Enter");await page.waitForURL("**/checkout");});
 for(const [id,value] of [["fullName","Accessibility QA"],["phone","0712345678"],["email","accessibility@example.invalid"],["address","Keyboard test - not submitted"],["instructions","Do not place an order"]]){
 await step("fill "+id+" by keyboard",async()=>{await tabTo(page.locator("#"+id));await page.keyboard.type(value);});
 }
 await step("delivery select keyboard",async()=>{await tabTo(page.locator("#zoneSlug"));await page.keyboard.press("Enter");await page.keyboard.press("ArrowDown");await page.keyboard.press("Enter");await page.waitForTimeout(600);});
 await step("payment radio Space",async()=>{await tabTo(page.locator('input[name="paymentPreference"]').first());await page.keyboard.press("Space");});
 await step("stop before submission",async()=>{await tabTo(page.locator('main button[type="submit"]'));});
 if(width===390)await page.screenshot({path:"docs/qa/UI-20/"+phase+"-keyboard-"+locale+".jpg",type:"jpeg",quality:60});
 row.finalUrl=new URL(page.url()).pathname;row.endCart=await page.evaluate(()=>localStorage.getItem("jojo-usafi.cart.v1"));await context.close();save();console.log(phase,width,locale,row.failures);
}result.complete=true;save();if(result.runs.some(r=>r.failures.length))process.exitCode=1;}finally{await browser.close();}
