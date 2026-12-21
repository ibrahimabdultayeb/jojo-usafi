import { build } from "vite";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

const path=name=>fileURLToPath(new URL(name,import.meta.url));
const {output}=await build({
  configFile:false,oxc:{jsx:{runtime:"automatic"}},logLevel:"error",resolve:{alias:{"@":resolve("src")}},
  define:{"process.env.NODE_ENV":JSON.stringify("production")},
  build:{write:false,lib:{entry:path("fixture.tsx"),formats:["iife"],name:"Fixture"}},
}).then(result=>Array.isArray(result)?result[0]:result);
const browser=await chromium.launch();
try{
  const page=await browser.newPage({viewport:{width:1024,height:600}});
  page.setDefaultTimeout(4000);
  await page.setContent('<style>*{box-sizing:border-box}.invisible{visibility:hidden}.col-start-1{grid-area:1/1}#app{padding:50px;display:flex;gap:28px}</style><div id="app"></div>');
  for(const asset of output) {
    if(asset.fileName.endsWith(".css"))await page.addStyleTag({content:asset.source});
    if(asset.type==="chunk")await page.addScriptTag({content:asset.code});
  }
  const data=[];
  for(const [name,height] of [["sm",32],["md",38],["lg",44]]) {
    const button=page.getByRole("combobox",{name,exact:true});
    const rect=await button.boundingBox();
    assert.equal(rect.height,height);
    await button.click();
    await page.waitForTimeout(240);
    const list=page.getByRole("listbox");
    const box=await list.boundingBox();
    const popup=page.locator(".glide-select__menu");
    const bounds=await popup.boundingBox();
    assert(Math.abs(name==="lg"?rect.x+rect.width-bounds.x-bounds.width:rect.x-bounds.x)<1);
    assert.equal(await list.locator(".glide-select__tag").count(),name==="md"?0:40);
    const rows=page.getByRole("option");
    const row=await rows.first().boundingBox();
    assert.equal(row.height,height-4);
    const pill=page.locator(".glide-select__pill");
    assert.equal(await pill.evaluate(el=>getComputedStyle(el).borderRadius),"12px");
    await rows.nth(2).hover();
    await page.waitForTimeout(250);
    await page.mouse.move(20,20);
    await page.waitForTimeout(200);
    assert.equal(await pill.evaluate(el=>getComputedStyle(el).opacity),name==="sm"?"0":"1");
    await rows.nth(2).hover();
    await page.mouse.down();
    await rows.nth(4).hover();
    await page.mouse.up();
    await popup.waitFor({state:"detached"});
    assert.equal(await button.locator(".glide-select__label").innerText(),"Item 4");
    await button.press("Enter");
    await page.keyboard.press("End");
    await page.waitForTimeout(230);
    const scroll=await list.evaluate(el=>el.scrollTop);
    assert(scroll>0);
    const last=await rows.last().boundingBox();
    assert(last.y+last.height<=box.y+box.height+1);
    await page.keyboard.press("Enter");
    await popup.waitFor({state:"detached"});
    assert.equal(await button.locator(".glide-select__label").innerText(),"Item 39");
    await button.click();
    await page.waitForTimeout(220);
    assert(await list.evaluate(el=>el.scrollTop>0));
    await page.mouse.click(5,5);
    const closing=await popup.evaluate(el=>getComputedStyle(el).animationDuration);
    assert.equal(closing,"0.12s");
    await popup.waitFor({state:"detached"});
    data.push({name,height,row:row.height,closing,scroll,remember:name!=="sm",drag:"Item 4",end:"Item 39"});
  }
  for(const name of ["Busy","Disabled"])assert(await page.getByRole("combobox",{name}).isDisabled());
  writeFileSync(path("component.json"),JSON.stringify({fixture:true,data,blocked:true},null,2)+"\n");
  console.log("Isolated GlideSelect checks passed");
}finally{await browser.close();}
