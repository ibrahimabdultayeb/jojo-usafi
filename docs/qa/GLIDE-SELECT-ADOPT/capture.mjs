import assert from "node:assert/strict";
import {combo, load, menu, openPage, out, run, save} from "./local.mjs";

const groups={
  owner:["products","inventory","orders","issues","reorder","goals"],
  order_staff:["orders","issues","reorder"],
  shop:["contact"],
};
const fields={
  products:["category","brand","sort","per"],orders:["per","zone","payment","placed","sort"],
  goals:["metric","startsOn"],contact:["kind"],
};
const results=[];
async function verify(page,trigger) {
  const id=await trigger.getAttribute("aria-controls");
  assert(id);
  const list=page.getByRole("listbox");
  assert.equal(await list.getAttribute("id"),id);
  const reading=await page.locator(menu).evaluate(el=>{
    const rect=el.getBoundingClientRect();
    const selected=el.querySelector('[aria-selected=true]');
    const check=selected?.querySelector(".glide-select__check");
    const points=[rect.left+12,rect.right-12].flatMap(x=>[rect.top+12,rect.bottom-12].map(y=>[x,y]));
    return {
      side:el.dataset.side,align:el.dataset.align,
      visible:rect.x>=0 && rect.y>=0 && rect.right<=innerWidth && rect.bottom<=innerHeight &&
        points.every(([x,y])=>el.contains(document.elementFromPoint(x,y))),
      selected:selected?.innerText,checked:!!check && getComputedStyle(check).visibility==="visible",
      rows:el.querySelectorAll("[role=option]").length,
      overflow:document.documentElement.scrollWidth>innerWidth,
    };
  });
  assert(reading.visible && reading.checked && !reading.overflow && reading.rows>=2,JSON.stringify(reading));
  return reading;
}
async function capture(page,route,role,lang,width) {
  console.log("checking",route,role,lang,width);
  await load(page,route,lang);
  const narrow=route==="products" && !(await page.locator('[id$=category][role=combobox]').isVisible());
  const sections=narrow?[["per"],["category","brand","sort"]]:[fields[route]??["per"]];
  const name=[route,role,lang,width].join("-");
  const shot=async file=>{
    const path="screens/"+name+"-"+file+".jpg";
    await page.screenshot({path:out(path),type:"jpeg",quality:82});
    return path;
  };
  for(const keys of sections) {
    const sheet=narrow && keys.length===3;
    if(sheet) {
      await page.locator("[data-admin-toolbar] button[aria-haspopup=dialog]:visible").click();
      await page.locator('[role=dialog] '+combo).first().waitFor();
      await page.waitForTimeout(420);
    }
    const controls=page.locator((sheet?'[role=dialog] ':"")+combo);
    assert.equal(await controls.count(),keys.length);
    await page.mouse.move(2,2);
    const closed=await shot((sheet?"sheet-":"")+"closed");
    for(const [i,key] of keys.entries()){
      const trigger=controls.nth(i);
      const label=await trigger.getAttribute("aria-label");
      assert(label && label.trim());
      const before=await trigger.boundingBox();
      assert.equal(before.height,44);
      if(width===390) await trigger.tap(); else await trigger.click();
      await page.locator(menu).waitFor();
      await page.waitForTimeout(250);
      const reading=await verify(page,trigger);
      const opened=await shot(key);
      await page.keyboard.press("Escape");
      await page.locator(".glide-select__menu").waitFor({state:"detached"});
      assert(await trigger.evaluate(e=>e===document.activeElement));
      assert.deepEqual(await trigger.boundingBox(),before);
      results.push({route,key,role,lang,width,label,closed,opened,...reading});
    }
  }
}
await run(async browser=>{
  for(const [role,routes] of Object.entries(groups)){
    for(const lang of ["en","sw"]){
      await Promise.all([390,1440].map(async width=>{
        const page=await openPage(browser,role,width);
        try {
          for(const route of routes) await capture(page,route,role,lang,width);
        } finally {await page.context().close();}
      }));
    }
  }
  assert.equal(results.length,88);
  save("screens.json",results.sort((a,b)=>a.opened.localeCompare(b.opened)));
});
