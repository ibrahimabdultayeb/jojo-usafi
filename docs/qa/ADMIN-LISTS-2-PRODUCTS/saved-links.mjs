import { session, out } from "./browser.mjs";
import { base } from "./local.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const {browser,page}=await session("owner","default");
const evidence=[];
page.setDefaultTimeout(10000);
const traffic=[];
page.on("response",r=>{if(r.url().includes("/records?")) traffic.push(new URL(r.url()).search)});
const ready=async()=>{
  await page.locator("[data-results][aria-busy=false]").waitFor();
  await page.waitForTimeout(600);
};
try {
  await page.setViewportSize({width:390,height:880});
  for(const kind of ["products","inventory"]){
    const url=base+"/admin/"+kind+"?lang=sw";
    const lane=kind==="products"?"hidden":"low";
    const wanted=kind==="products"?50:10;
    await page.goto(url);
    await ready();
    assert.equal(await page.locator("[data-sku]").count(),25);
    await page.locator("[data-admin-toolbar] select:visible").selectOption(String(wanted));
    await ready();
    assert.equal(await page.locator("[data-sku]").count(),wanted);
    await page.goto(url+"&per=10&view=board&page=1&lane="+lane);
    await ready();
    assert.equal(await page.locator("[aria-current=true][aria-controls]").count(),1);
    const selected=page.locator("[data-column="+lane+"]");
    const x=await selected.evaluate(c=>c.getBoundingClientRect().left);
    assert(x>=0&&x<70);
    traffic.length=0;
    await selected.locator("button").last().click();
    await page.waitForTimeout(1000);
    assert.equal(await selected.locator("[data-sku]").count(),20);
    assert.equal(traffic.length,1,"Show more after selecting a phone lane: "+traffic);
    assert(traffic[0].includes("column="+lane));
    const link=selected.locator("[data-sku]").nth(12).locator("a").last();
    await link.evaluate(e=>e.scrollIntoView({behavior:"instant",block:"center"}));
    await page.waitForTimeout(600);
    const before=await page.evaluate(()=>scrollY), prior=page.url();
    await link.click();
    await page.locator("#receive-stock").waitFor();
    assert(page.url().includes("lang=sw"));
    if(kind==="inventory") await page.locator("#receive-stock input[inputmode=numeric]").first().waitFor();
    await page.goBack();await page.waitForURL(prior);await ready();
    const after=await page.evaluate(()=>scrollY);
    const restored=await selected.evaluate(c=>c.getBoundingClientRect().left);
    assert.equal(await selected.locator("[data-sku]").count(),20);
    assert(Math.abs(before-after)<=2&&Math.abs(x-restored)<1);
    await page.goto(url);await ready();
    assert.equal(await page.locator("[data-sku]").count(),wanted);
    evidence.push({kind,locale:"sw",width:390,default:25,remembered:wanted,lane,x,restored,before,after});
    console.log(evidence.at(-1));
  }
  writeFileSync(out("saved-links.json"),JSON.stringify(evidence,null,2)+"\n");
} finally {await browser.close()}
