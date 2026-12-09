// Regression for the supported hydration hypothesis, not proof of the historical report.
import {chromium} from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch(),rows=[];
try {
 for(const locale of ["en","sw"]) for(const width of [390,1440]) {
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.addInitScript(locale=>{localStorage.setItem("jojo-usafi.locale.v1",locale);sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");},locale);
  await context.route("**/*",route=>route.request().method()==="GET"?route.continue():route.abort());
  const page=await context.newPage();
  let errors=[];
  page.on("pageerror",error=>errors.push(error.message.slice(0,500)));
  page.on("console",message=>{if(message.type()==="error" && /#418|hydrat/i.test(message.text())) errors.push(message.text().slice(0,500));});
  for(const query of ["category=housekeeping","brand=multix"]){
   errors=[];
   const response=await page.goto("http://localhost:3015"+(locale==="sw"?"/sw":"")+"/shop?"+query);
   await page.waitForTimeout(3100);
   const row={locale,width,query,status:response.status(),main:await page.locator("main#main").count(),controls:await page.locator(".filter-tabs-scroll").count(),pendingButtons:await page.locator('main button[aria-busy=true]').count(),visibleLoaders:await page.locator(".lattice-loader:visible").count(),errors:[...errors]};
   rows.push(row);
   assert.equal(row.status,200);
   assert.equal(row.main,1,"duplicate streamed main");assert.equal(row.controls,1,"duplicate streamed shop");
   assert.equal(row.pendingButtons,0,"hydration-dependent cart buttons stuck");assert.equal(row.visibleLoaders,0);
   assert.deepEqual(row.errors,[]);
  }
  await context.close();
 }
 assert.equal(rows.length,8);
 console.log("PASS 8 EN/SW filtered-shop hydration/cart-loader regression cases");
}finally{await browser.close();fs.writeFileSync("docs/qa/UI-15/cart-hydration-results.json",JSON.stringify(rows,null,2)+"\n");}
