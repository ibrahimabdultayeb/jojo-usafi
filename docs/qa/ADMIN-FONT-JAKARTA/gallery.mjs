import assert from "node:assert/strict";
import { chromium } from "playwright";
import { output } from "./views.mjs";
import { pathToFileURL } from "node:url";

const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  await page.route("**/*",r=>r.request().url().startsWith("file:")?r.continue():r.abort());
  await page.goto(pathToFileURL(output("index.html")).href);
  for(const width of ["1440","390"]) {
    await page.selectOption("#width",width);
    for(const value of await page.locator("#screen option").evaluateAll(opts=>opts.map(o=>o.value))) {
      await page.selectOption("#screen",value);
      const dimensions=await page.evaluate(async()=>{
        await document.fonts.ready;
        await Promise.all(Array.from(document.images,img=>img.decode()));
        return Array.from(document.images,img=>[img.naturalWidth,img.naturalHeight]);
      });
      assert.equal(dimensions.length,2);
      assert(dimensions.every(([w,h])=>w===Number(width)&&h>700));
      console.log(value,width,dimensions.map(([,h])=>h).join("/"));
      if (value==="customer") await page.screenshot({path:"tmp/jakarta-compare-"+width+".jpg",quality:85});
    }
  }
} finally { await browser.close(); }
