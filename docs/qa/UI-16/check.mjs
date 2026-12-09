import {chromium} from "playwright";
import fs from "node:fs";
import axe from "axe-core";
import assert from "node:assert/strict";
const browser=await chromium.launch();
const timer=setTimeout(()=>browser.close(),90000);
const results=[];
try{
 for(const locale of ["en","sw"]){
  const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:"reduce"});
  await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
  const page=await context.newPage();
  await page.goto("http://localhost:3016"+(locale==="sw"?"/sw/haipo":"/this-does-not-exist"),{waitUntil:"networkidle"});
  await page.addScriptTag({content:axe.source});
  const a=await page.evaluate(()=>window.axe.run(".recovery",{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}}));
  const violations=a.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));
  for(const width of [320,390,430,768,1024,1440,1920,3440]){
   await page.setViewportSize({width,height:900});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.ok(parseFloat(await page.locator(".recovery-tile").first().evaluate(e=>getComputedStyle(e).transitionDuration))<=0.00001);
   const tabs=await page.locator(".recovery a").evaluateAll(es=>es.map(e=>e.getAttribute("href")));
   await page.locator(".recovery-primary").focus();
   for(let i=0;i<tabs.length;i++){
    assert.equal(await page.locator(".recovery a").nth(i).evaluate(e=>e===document.activeElement),true);
    assert.notEqual(await page.locator(".recovery a").nth(i).evaluate(e=>getComputedStyle(e).outlineStyle),"none");
    await page.keyboard.press("Tab");
   }
   if(width===390||width===1440){
    await page.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0);});
    const path="docs/qa/UI-16/"+locale+"-"+width+".jpg";
    await page.screenshot({path,type:"jpeg",quality:65,fullPage:true,animations:"disabled"});
    assert.ok(fs.statSync(path).size<150000);
   }
   results.push({locale,width,noOverflow:true,keyboardOrder:tabs,violations,title:await page.title()});
  }
  await page.locator(".recovery-primary").focus();
  await Promise.all([page.waitForURL(/\/shop$/),page.keyboard.press("Enter")]);
  await context.close();
 }
 if(process.env.UI16_ERROR_HARNESS==="1"){
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en"));
 await page.goto("http://localhost:3016/ui16-test-error",{waitUntil:"networkidle"});
 await page.getByRole("button",{name:"Trigger isolated UI-16 error"}).click();
 await page.getByRole("heading",{name:"This page couldn’t load"}).waitFor();
 assert.equal(await page.getByText("UI16_PRIVATE_SENTINEL").count(),0);
 await page.screenshot({path:"docs/qa/UI-16/error-1440.jpg",type:"jpeg",quality:65,fullPage:true});
 await page.getByRole("button",{name:"Try again"}).click();
 await page.getByRole("button",{name:"Trigger isolated UI-16 error"}).waitFor();
 fs.writeFileSync("docs/qa/UI-16/error.json",JSON.stringify({harness:"temporary route throwing a client render error under actual EN boundary",reset:true,noTechnicalDetails:true})+"\n");
 }
 assert.equal(results.flatMap(r=>r.violations).length,0);
 console.log("PASS 16 viewports, EN/SW recovery axe, keyboard, screenshots");
}finally{clearTimeout(timer);await browser.close();fs.writeFileSync("docs/qa/UI-16/browser.json",JSON.stringify(results,null,2)+"\n");}
