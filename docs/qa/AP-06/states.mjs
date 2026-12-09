import {chromium} from "playwright";import fs from "node:fs";import assert from "node:assert/strict";import {guard} from "./safety.mjs";
const browser=await chromium.launch(),results=[];
try{for(const width of [390,1440])for(const locale of ["en","sw"]){
 const context=await browser.newContext({viewport:{width,height:900},serviceWorkers:"block"}),events=[];await guard(context,events,1200);
 await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
 const page=await context.newPage(),prefix=locale==="sw"?"/sw":"",row={width,locale,events,checks:[]};results.push(row);page.setDefaultTimeout(8000);
 async function tabTo(loc){await loc.waitFor({state:"visible"});for(let i=0;i<400;i++){if(await loc.evaluate(e=>e===document.activeElement))return;await page.keyboard.press("Tab");}throw Error("Unreachable control");}
 async function check(name,fn){try{row.checks.push({name,pass:true,data:await fn()});}catch(e){row.checks.push({name,pass:false,error:e.message.slice(0,250)});}}
 await page.goto("http://localhost:3016"+prefix+"/");
 if(width===390)await check("menu trap and Escape return",async()=>{
  const trigger=page.locator('[data-qa-anchor="menu"]');await tabTo(trigger);await page.keyboard.press("Space");const dialog=page.getByRole("dialog");await dialog.waitFor();
  for(let i=0;i<18;i++){await page.keyboard.press("Tab");assert.ok(await dialog.evaluate(e=>e.contains(document.activeElement)));}
  await page.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});assert.ok(await trigger.evaluate(e=>e===document.activeElement));
 });
 await check("motion toggle Space",async()=>{const toggle=page.locator("footer .showroom-motion-toggle");await tabTo(toggle);const was=await toggle.getAttribute("aria-pressed");await page.keyboard.press("Space");assert.notEqual(await toggle.getAttribute("aria-pressed"),was);return {pressed:await toggle.getAttribute("aria-pressed")};});
 await check("search Enter gives empty results",async()=>{
  if(width===390){await tabTo(page.locator('[data-qa-anchor="search-toggle"]'));await page.keyboard.press("Enter");}
  const search=page.locator('header input[type="search"]:visible').first();await tabTo(search);await page.keyboard.type("ap06nothingmatches");await page.keyboard.press("Enter");await page.waitForURL("**/shop?q=ap06nothingmatches");
  const status=page.locator('main p[role="status"]');await status.waitFor();return {result:await status.textContent()};
 });
 await page.goto("http://localhost:3016"+prefix+"/track-order");await page.waitForTimeout(900);
 await check("invalid lookup keyboard and accessible error",async()=>{
  await tabTo(page.locator('main [name="orderNumber"]'));await page.keyboard.type("AP06-INVALID");await tabTo(page.locator('main [name="phone"]'));await page.keyboard.type("1");
  await tabTo(page.locator('main button[type="submit"]'));await page.keyboard.press("Enter");
  await page.locator('main button[aria-busy="true"]').waitFor();
  const pending=await page.locator("main form").evaluate(el=>({status:[...el.querySelectorAll('[role="status"]')].map(e=>e.textContent?.trim()),loaders:[...el.querySelectorAll(".lattice-loader")].map(e=>({hidden:e.getAttribute("aria-hidden"),role:e.getAttribute("role")})),button:el.querySelector('button[type="submit"]')?.textContent?.trim()}));
  assert.ok(pending.status.some(Boolean));assert.ok(pending.loaders.length&&pending.loaders.every(l=>l.hidden==="true"&&l.role===null));
  await page.locator('main [role="alert"]').waitFor();row.tracking={pending,error:await page.locator('main [role="alert"]').textContent(),phone:await page.locator("#phone").inputValue(),invalid:await page.locator("#phone").getAttribute("aria-invalid")};assert.equal(await page.locator("#phone").getAttribute("aria-invalid"),"true");
  const cdp=await context.newCDPSession(page),ax=await cdp.send("Accessibility.getFullAXTree");
  return {pending,error:await page.locator('main [role="alert"]').textContent(),describedBy:await page.locator("#phone").getAttribute("aria-describedby"),phoneAX:ax.nodes.filter(n=>n.role?.value==="textbox").map(n=>({name:n.name?.value,description:n.description?.value,properties:n.properties}))};
 });
 await context.close();fs.writeFileSync("docs/qa/AP-06/states.json",JSON.stringify(results,null,2));console.log(width,locale,row.checks.map(c=>[c.name,c.pass]));
}}finally{await browser.close();}
