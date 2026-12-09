import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const phase = process.argv[2] || "all";
const browser = await chromium.launch({headless:true});
const widths = [390,430,768,1024,1440,1920,3440];
const summary = {focus:0,actions:0,icons:0,images:[]};
try {
  for(const width of widths) for(const mode of ["inventory","media"]) for(const locale of ["en","sw"]) {
    const page = await browser.newPage({viewport:{width,height:900},reducedMotion:"reduce"});
    await page.clock.install();
    const errors=[]; page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(5000);
    async function open(state) {
      await page.goto(pathToFileURL(path.resolve("docs/qa/UI-06/render/index.html")).href+"?"+new URLSearchParams({mode,locale,state}));
      await page.locator(".admin-route-content").waitFor();
    }
    if(["focus","all"].includes(phase)) {
      await open("filtered");
      for(const control of [".admin-state button",".admin-order-filters > button"]) for(const activation of ["Enter","click"]) {
        await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
        const button=page.locator(control);
        await button.waitFor();
        if(activation==="click") await button.click();
        else { await button.focus(); await button.press("Enter"); }
        await page.locator(".inventory-card").waitFor();
        assert.equal(await page.getByRole("searchbox").evaluate(el=>el===document.activeElement),true,
          JSON.stringify({width,mode,locale,control,activation})+" must restore search focus");
        summary.focus++;
      }
    }
    if(["actions","icons","all"].includes(phase)) for(const state of ["error","forbidden","signed-out","empty","filtered","slow"]) {
      await open(state);
      if(state==="filtered") await page.getByRole("searchbox").fill("NO-MATCH-FIXTURE");
      if(state==="slow") await page.clock.fastForward(12001);
      await page.locator(state==="slow" ? ".admin-loading-slow" : ".admin-state").waitFor();
      if(["actions","all"].includes(phase)) {
        const boxes=await page.locator(".admin-state-actions > :is(a,button), .admin-loading-slow > :is(a,button)").evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {height:r.height,top:r.top,left:r.left};}));
        assert.ok(boxes.length>0);
        for(const box of boxes) assert.equal(box.height,48,JSON.stringify({width,mode,locale,state,box}));
        // At mobile sizes actions intentionally stack; compare top alignment only in a horizontal row.
        if(boxes.length>1 && boxes[0].left!==boxes[1].left) assert.equal(boxes[0].top,boxes[1].top);
        summary.actions++;
      }
      if(["icons","all"].includes(phase) && ["forbidden","signed-out"].includes(state)) {
        assert.equal(await page.locator(".admin-state-icon svg path").first().getAttribute("d"),"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z");
        summary.icons++;
      }
      if(phase==="all" && [390,1440].includes(width) && mode==="inventory" && locale==="en" && ["error","forbidden"].includes(state)) {
        const filename="inventory-en-"+state+"-"+width+".jpg";
        const target=path.resolve("docs/qa/UI-06",filename);
        await page.screenshot({path:target,type:"jpeg",quality:75,fullPage:true});
        const bytes=fs.statSync(target).size;
        assert.ok(bytes<150000);
        summary.images.push({filename,bytes});
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    }
    assert.deepEqual(errors,[]);
    await page.close();
  }
  console.log(JSON.stringify(summary,null,2));
} finally {await browser.close();}
