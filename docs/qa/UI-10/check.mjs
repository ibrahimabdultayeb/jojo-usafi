// Read-only public storefront checks. No account, order or settings mutations.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import net from "node:net";
import {spawn} from "node:child_process";
import {chromium} from "playwright";
import ts from "typescript";
const exports = {};
new Function("exports", ts.transpileModule(await fs.readFile("src/lib/catalogue/category-labels.ts","utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(exports);
const labels = exports.CATEGORY_LABELS;
const port = await new Promise(resolve => { const s=net.createServer(); s.listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>resolve(p));}); });
const base="http://localhost:"+port;
const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-p",String(port)],{windowsHide:true,stdio:"ignore"});
const stopped=new Promise(resolve=>server.once("exit",resolve));
const result={at:new Date().toISOString(),cases:[]};
let browser;
const clean=s=>s.replace(/\s+/g," ").trim();
try {
 for(let i=0;i<100;i++){try{await fetch(base+"/robots.txt");break;}catch{await new Promise(r=>setTimeout(r,200));}}
 await fs.writeFile("tmp/UI-10/url.txt",base);
 browser=await chromium.launch();
 for(const locale of ["en","sw"]) for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:950},reducedMotion:"reduce"});
  await context.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),locale);
  const page=await context.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const prefix=locale==="sw"?"/sw":"";
  const go=async path=>{await page.goto(base+prefix+path,{waitUntil:"domcontentloaded"}); await page.waitForTimeout(800);};
  await go("/");
  const tiles=await page.locator(".showroom-need-tile").evaluateAll(nodes=>nodes.map(n=>({href:n.getAttribute("href"),text:n.querySelector(".showroom-tile-copy > span").textContent})));
  for(const tile of tiles){const slug=new URL(tile.href,base).searchParams.get("category");if(slug)assert.ok(tile.text.endsWith(labels[locale][slug]));}
  if(locale==="sw" && width===390) await page.locator("#shop-by-need").screenshot({path:"docs/qa/UI-10/sw-390-tiles.jpg",type:"jpeg",quality:72});
  await go("/shop");
  const footer=await page.locator(".showroom-footer-grid > div:nth-child(2) ul a").evaluateAll(nodes=>nodes.map(n=>({href:n.getAttribute("href"),text:n.textContent.trim()})));
  for(const item of footer){const slug=new URL(item.href,base).searchParams.get("category");if(slug)assert.equal(item.text,labels[locale][slug]);}
  const tabs=(await page.locator(".shop-filter-tabs [role=radio]").allTextContents()).map(clean);
  assert.deepEqual(tabs.slice(1),footer.slice(1).map(x=>x.text));
  const ordered=footer.slice(1).map(x=>new URL(x.href,base).searchParams.get("category")??"kitchen");
  assert.deepEqual(tiles.map(x=>new URL(x.href,base).searchParams.get("category")??"kitchen"),ordered.filter(x=>x!=="vehicle-care"));
  const checked=[];
  for(const item of footer.filter(x=>x.href.includes("?category="))){
   const slug=new URL(item.href,base).searchParams.get("category");
   await go("/shop?category="+slug);
   const label=labels[locale][slug];
   assert.equal(clean(await page.locator("h1").textContent()),label);
   assert.ok((await page.locator('nav[aria-label="Breadcrumb"]').textContent()).includes(label));
   assert.equal(clean(await page.locator('.shop-filter-tabs [aria-checked="true"]').textContent()),label);
   const bounds=await page.locator(".filter-tabs-scroll").evaluate(n=>{const a=n.querySelector('[aria-checked="true"]').getBoundingClientRect(),b=n.getBoundingClientRect();return {left:a.left,right:a.right,stripLeft:b.left+n.clientLeft,stripRight:b.left+n.clientLeft+n.clientWidth,scrollY:window.scrollY};});
   assert.ok(bounds.left>=bounds.stripLeft-1 && bounds.right<=bounds.stripRight+1);
   if(slug==="laundry-care" && ((locale==="sw"&&width===1440)||(locale==="en"&&width===390)))
    await page.screenshot({path:`docs/qa/UI-10/${locale}-${width}-shop.jpg`,type:"jpeg",quality:72});
   const product=page.locator('a[href*="/product/"]').first();
   if(await product.count()){
    const href=await product.getAttribute("href");
    await page.goto(base+href,{waitUntil:"domcontentloaded"}); await page.waitForTimeout(500);
    assert.ok((await page.locator('nav[aria-label="Breadcrumb"]').textContent()).includes(label));
    assert.ok((await page.locator("dd").allTextContents()).map(clean).includes(label));
   }
   checked.push({slug,label,bounds});
  }
  if(width===390){
   await go("/shop");
   await page.locator('[data-qa-anchor="menu"]').click();
   const menu=page.locator('dialog[open]');
   await menu.waitFor();
   const menuLinks=await menu.locator('a[href*="?category="]').evaluateAll(nodes=>nodes.map(n=>({href:n.getAttribute("href"),text:n.textContent.trim()})));
   assert.ok(menuLinks.length>0);
   for(const item of menuLinks)assert.equal(clean(item.text),labels[locale][new URL(item.href,base).searchParams.get("category")]);
   if(locale==="sw")await page.screenshot({path:"docs/qa/UI-10/sw-390-menu.jpg",type:"jpeg",quality:72});
  }
  result.cases.push({locale,width,ordered,checked,errors});
  await context.close();
 }
 for(const file of await fs.readdir("docs/qa/UI-10")) if(file.endsWith(".jpg")) assert.ok((await fs.stat("docs/qa/UI-10/"+file)).size<150*1024,file);
 result.passed=true;
 console.log("PASS",result.cases.length,"bilingual viewport cases");
 await fs.writeFile("docs/qa/UI-10/measurements.json",JSON.stringify(result,null,2)+"\n");
 // Brief bounded window for Preview; server always stops in finally.
 await new Promise(r=>setTimeout(r,20000));
} finally {await browser?.close();server.kill();await stopped;}
