import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
const source=readFileSync("docs/qa/UX-02/capture-extra.mjs","utf8");
const tiles=new Function(source.slice(source.indexOf("const tiles ="),source.indexOf("const drawer ="))+"return tiles;")();
const browser=await chromium.launch();const out=[];
try {
 for(const locale of ["en","sw"])for(const width of [390,430,1024,1920,3440]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
  await page.goto("http://localhost:3012"+(locale==="sw"?"/sw":"/"),{waitUntil:"networkidle"});
  await page.evaluate(()=>document.fonts.ready);
  const links=page.locator("#shop-by-need .showroom-need-tile");
  await links.first().scrollIntoViewIfNeeded();await page.waitForTimeout(200);
  const measured=await tiles(page);
  assert.equal(measured.length,5);
  const overlaps=measured.flatMap(t=>["eyebrow","heading","brands","cta"].filter(part=>t[part].overlapsImageBox).map(part=>({title:t.title,part,overlap:t[part].overlapsImageBox})));
  if(width<640) assert.deepEqual(overlaps,[]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await links.first().focus();await page.keyboard.press("Tab");
  assert.equal(await links.nth(1).evaluate(e=>e===document.activeElement),true,await page.evaluate(()=>document.activeElement.outerHTML));
  assert.deepEqual(errors,[]);
  out.push({locale,width,reducedMotion:true,tiles:measured,keyboard:true,overflow:false,overlaps,overlapPass:overlaps.length===0,errors});
  await page.close();
 }
}finally{await browser.close();}
writeFileSync(new URL("supplement.json",import.meta.url),JSON.stringify(out,null,2));
console.log(JSON.stringify({completed:out.length,keyboardPassed:out.filter(x=>x.keyboard).length,overlapFailures:out.filter(x=>!x.overlapPass).map(x=>({locale:x.locale,width:x.width,overlaps:x.overlaps}))}));
