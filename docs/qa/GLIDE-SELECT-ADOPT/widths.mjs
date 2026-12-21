import assert from "node:assert/strict";
import {combo,load,menu,openPage,run,save} from "./local.mjs";
const summary=[];
await run(async browser=>{
  const page=await openPage(browser,"owner",430,true);
  for(const width of [430,768,1024,1440,1920,3440]){
    await page.setViewportSize({width,height:980});
    for(const route of ["products","orders","goals","contact"]){
      await load(page,route,"sw");
      if(route==="products" && !await page.locator("button[id$=sort]:visible").count()){
        await page.locator("[data-admin-toolbar] button[aria-haspopup=dialog]:visible").click();
        await page.waitForTimeout(450);
      }
      const controls=page.locator(combo);
      const count=await controls.count();
      const targets=page.locator((route==="products"&&await page.locator("[role=dialog]:visible").count()?"[role=dialog] ":"")+combo);
      const cut=await controls.evaluateAll(nodes=>nodes.filter(n=>{
        const l=n.querySelector(".glide-select__label");
        return l.scrollWidth>l.clientWidth+1;
      }).map(n=>n.ariaLabel));
      const trigger=targets.last();
      await trigger.click();
      const box=await page.locator(menu).boundingBox();
      const visible=box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=980;
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
      await page.keyboard.press("Escape");
      assert(visible && !overflow && count===({products:4,orders:5,goals:2,contact:1})[route]);
      console.log(route,width,cut);
      summary.push({route,width,count,visible,overflow,cut});
    }
  }
  save("widths.json",summary);
});
