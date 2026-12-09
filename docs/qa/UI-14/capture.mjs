import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const dir=path.resolve("docs/qa/UI-14");
const browser=await chromium.launch({headless:true});
const results=[];
let captures=0;
try {
for(const width of [390,430,768,1024,1440,1920,3440]) {
 for(const mode of ["inventory","media","products"]) for(const locale of ["en","sw"]) for(const state of ["empty","error","success"]) {
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(path.resolve("tmp/UI-14-render/index.html")).href+"?"+new URLSearchParams({mode,locale,state}));
  await page.locator(".admin-route-content").waitFor();
  if(state!=="success") await page.locator(".admin-state").waitFor();
  else await page.getByText("Isolated test product",{exact:true}).first().waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw new Error("Overflow "+[width,mode,locale,state]);
  if(errors.length) throw new Error(errors.join(";"));
  if(state==="empty") {
    const action=page.locator(".admin-state a");
    if(await action.getAttribute("href")!==(mode==="products"?"/admin/more/catalogue-sync":"/admin/products")) throw new Error("Wrong empty destination");
    if(await action.innerText()!==(locale==="en"?"View catalogue":"Tazama katalogi")) throw new Error("Wrong action copy");
    await action.focus();await page.keyboard.press("Tab");await page.keyboard.press("Shift+Tab");
    if(!await action.evaluate(el=>el===document.activeElement)) throw new Error("Keyboard action unavailable");
  }
  if(state==="error") {
    if(await page.locator(".inventory-card").count()) throw new Error("Error renders stock");
    if(!(await page.locator(".admin-state").innerText()).includes(locale==="en"?"Owner":"Mmiliki")) throw new Error("Missing recovery guidance");
  }
  if(width===390 && ((mode==="inventory" && locale==="en" && ["empty","error","success"].includes(state)) || (mode==="products" && locale==="sw" && state==="empty"))) {
    const file=path.join(dir,[mode,locale,state,width].join("-")+".jpg");
    await page.screenshot({path:file,type:"jpeg",quality:72,fullPage:true});
    if(fs.statSync(file).size>=150000) throw new Error("Screenshot too large");
    captures++;
  }
  if(state==="error") {
    await page.locator(".admin-state button").press("Enter");
    await page.locator(".admin-loading-center").waitFor();
  }
  results.push({width,mode,locale,state,motion:"reduce",passed:true});
  await page.close();
 }
 console.log("Checked width "+width);
}
fs.writeFileSync(path.join(dir,"browser-results.json"),JSON.stringify({evidence:"Isolated synthetic components; not authenticated RLS runtime",captures,results},null,2)+"\n");
console.log(results.length+" cases passed; "+captures+" JPGs at q72");
} finally {await browser.close();}
