import {chromium} from "playwright";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
try{
 await page.addInitScript(()=>{localStorage.setItem("jojo-usafi.locale.v1","en");sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");});
 await page.goto("http://localhost:3015");
 await page.keyboard.press("Escape");
 await page.route("**/shop**",async route=>{
  if(route.request().headers().rsc==="1"){await new Promise(r=>setTimeout(r,500));return route.abort();}
  return route.fulfill({status:503,contentType:"text/html",body:"<!doctype html><h1>Isolated network failure fixture</h1>"});
 });
 await page.locator('[data-qa-anchor=nav-shop]').focus();
 await page.keyboard.press("Enter");
 await page.getByText("Isolated network failure fixture").waitFor();
 assert.equal(await page.locator(".lattice-loader").count(),0);
 await page.goBack();
 await page.waitForTimeout(3100);
 assert.equal(await page.locator(".workspace-loader-overlay,.workspace-loader-route").count(),0);
 assert.equal(await page.locator('[data-qa-anchor=cart] .lattice-loader').count(),0);
 writeFileSync("docs/qa/UI-15/navigation-error.json",JSON.stringify({result:"PASS",scenario:"Keyboard link activation; aborted RSC and intercepted 503 document fallback; back restores settled page. No server mutation."}));
}finally{await browser.close();}
