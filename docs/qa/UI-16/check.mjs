// Read-only production checks. No auth resets, account creation or database writes.
import { chromium } from "playwright";
import axe from "axe-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch();
const rows=[];
try {
 for(const locale of ["en","sw"]) {
  const context=await browser.newContext({reducedMotion:"reduce"});
  await context.addInitScript(locale=>localStorage.setItem("jojo-usafi.locale.v1",locale),locale);
  const page=await context.newPage();
  for(const width of [320,390,430,768,1024,1440,1920,3440]) {
   console.log("Checking",locale,width);
   await page.setViewportSize({width,height:900});
   const r=await page.goto("http://localhost:3016"+(locale==="sw"?"/sw/haipo":"/this-does-not-exist"),{waitUntil:"networkidle"});
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(r.status(),404);
   assert.equal(await page.locator("h1").count(),1);
   assert.equal(await page.locator(".recovery-tile").count(),5);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const title=await page.title();
   assert.ok(title.includes(locale==="sw"?"Ukurasa haukupatikana":"Page not found"),title);
   const links=page.locator(".recovery a");
   const tabs=[];
   await links.first().focus();
   for(let i=0;i<await links.count();i++) {
    assert.equal(await links.nth(i).evaluate(el=>el===document.activeElement),true);
    tabs.push(await links.nth(i).getAttribute("href"));
    assert.notEqual(await links.nth(i).evaluate(el=>getComputedStyle(el).outlineStyle),"none");
    if(i+1<await links.count()) await page.keyboard.press("Tab");
   }
   const motion=await page.locator(".recovery-tile").first().evaluate(el=>getComputedStyle(el).transitionDuration);
   assert.ok(parseFloat(motion) <= 0.00001);
   let violations=[];
   if(width===390 || width===1440) {
    await page.addScriptTag({content:axe.source});
    const result=await page.evaluate(async()=>window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}}));
    violations=result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));
    await page.locator("h1").evaluate(el=>el.focus());
    await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
    const file="docs/qa/UI-16/"+locale+"-"+width+".jpg";
    await page.screenshot({path:file,type:"jpeg",quality:65,fullPage:true});
    assert.ok(fs.statSync(file).size<150000,file);
   }
   rows.push({locale,width,title,noOverflow:true,keyboardOrder:tabs,reducedMotion:motion,violations});
  }
  // Keyboard activation of the primary action reaches the real shop.
  await page.locator(".recovery-primary").focus();
  await Promise.all([page.waitForURL(/\/shop$/),page.keyboard.press("Enter")]);
  await context.close();
 }
 if(process.env.UI16_ERROR_HARNESS==="1") {
  const context=await browser.newContext({viewport:{width:1440,height:900}});
  await context.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en"));
  const page=await context.newPage();
  await page.goto("http://localhost:3016/ui16-test-error",{waitUntil:"networkidle"});
  await page.getByRole("button",{name:"Trigger isolated UI-16 error"}).click();
  await page.getByRole("heading",{name:"This page couldn’t load"}).waitFor();
  assert.equal(await page.getByText("UI16_PRIVATE_SENTINEL").count(),0);
  await page.screenshot({path:"docs/qa/UI-16/error-1440.jpg",type:"jpeg",quality:65,fullPage:true});
  await page.getByRole("button",{name:"Try again"}).click();
  await page.getByRole("button",{name:"Trigger isolated UI-16 error"}).waitFor();
  fs.writeFileSync("docs/qa/UI-16/error.json",JSON.stringify({harness:"temporary client render failure under real EN error boundary",reset:true,noTechnicalDetails:true})+"\n");
  await context.close();
 }
} finally {
 await browser.close();
 fs.writeFileSync("docs/qa/UI-16/browser.json",JSON.stringify(rows,null,2)+"\n");
}
console.log(JSON.stringify(rows.map(({locale,width,violations})=>({locale,width,violations})),null,2));
assert.equal(rows.flatMap(r=>r.violations).length,0,"axe violations");
