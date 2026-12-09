import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
const base=process.env.UX03_BASE ?? "http://localhost:3013";
const browser=await chromium.launch();
const results=[];
try {
  for(const locale of ["en","sw"]) for(const width of [390,1024]) {
    const context=await browser.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
    await context.addInitScript(locale=>localStorage.setItem("jojo-usafi.locale.v1",locale),locale);
    const page=await context.newPage();
    await page.goto(base+(locale==="sw"?"/sw":"/"),{waitUntil:"networkidle"});
    const tiles=page.locator("#shop-by-need .showroom-need-tile");
    assert.equal(await tiles.count(),5);
    await tiles.first().focus();
    for(let i=0;i<5;i++) {
      assert.equal(await tiles.nth(i).evaluate(el=>el===document.activeElement),true);
      if(i<4) await page.keyboard.press("Tab");
    }
    assert.equal(await page.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches),true);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    const href=await tiles.first().getAttribute("href");
    await tiles.first().focus();
    await Promise.all([page.waitForURL(url=>url.pathname.endsWith("/shop")),page.keyboard.press("Enter")]);
    assert.equal(new URL(page.url()).pathname+new URL(page.url()).search,href);
    results.push({locale,width,reducedMotion:true,keyboardOrder:true,enterDestination:href,passed:true});
    await context.close();
  }
} finally {await browser.close();}
fs.writeFileSync("docs/qa/UI-13/accessibility.json",JSON.stringify(results,null,2)+"\n");
console.log("PASS: four reduced-motion/keyboard production cases");
