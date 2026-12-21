// Hold the full Jakarta download until the toolbar and results are visible.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { session, out, url } from "./browser.mjs";
import { inspect } from "../ADMIN-FONT-JAKARTA/inspect.mjs";

function geometry() {
  return [...document.querySelectorAll(
    "main h1,[data-admin-toolbar],select,[data-admin-toolbar] [role=radio],[data-page-bar]," +
    "[data-page-bar] button,[data-column] h3,[data-column] h3 span,[data-sku],[aria-current=true]"
  )].filter(node=>node.offsetWidth).map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return [x,y,width,height];
  });
}
const results=[];
const {browser,page}=await session("owner");
try {
  for (const width of [390,1440,2560]) for (const lang of ["en","sw"]) for (const view of ["list","board"]) {
    await page.setViewportSize({ width, height:width===390?890:1000 });
    let release, requests=0;
    const gate=new Promise(done=>{release=done});
    const pattern=/\.woff2(?:\?|$)/;
    await page.route(pattern,async route=>{
      assert.equal(new URL(route.request().url()).origin,new URL(url).origin);
      requests++;
      await gate;
      await route.continue();
    });
    try {
      const lane=width===390 && view==="board" ? "&lane=now" : "";
      await page.goto(url+"?lang="+lang+"&per=10&view="+view+lane,{waitUntil:"domcontentloaded"});
      await page.locator("[data-sku]").first().waitFor({state:"attached"});
      await page.waitForTimeout(900);
      assert.equal(requests,1);
      const initial=await page.evaluate(()=>document.fonts.status==="loading" &&
        [...document.fonts].some(f=>f.family==="Jakarta Initial" && f.status==="loaded"));
      assert(initial);
      const before=await page.evaluate(geometry);
      release();
      const loaded=await page.evaluate(async()=>{
        await document.fonts.ready;
        return [...document.fonts].some(f=>/^jakarta$/i.test(f.family) && f.status==="loaded");
      });
      assert(loaded);
      await page.waitForTimeout(400);
      const after=await page.evaluate(geometry);
      assert.equal(before.length,after.length);
      const maxShift=Math.max(...before.flatMap((row,i)=>row.map((n,j)=>Math.abs(n-after[i][j]))));
      if (lane) assert.equal(await page.locator('[aria-current=true][aria-controls]').getAttribute("aria-label"),
        lang==="en"?"Order now":"Agiza sasa");
      const {digits,segments,maxEdge,weights,families,issues,wrapped}=await page.evaluate(inspect);
      const row={width,lang,view,initial,loaded,boxes:before.length,maxShift,digits,segments,maxEdge,weights,families,issues,wrapped};
      results.push(row);
      console.log(width,lang,view,maxShift,issues,wrapped);
    } finally {
      release();
      await page.unroute(pattern);
    }
  }
} finally {
  await browser.close();
  writeFileSync(out("font-swap.json"),JSON.stringify(results,null,2)+"\n");
}
assert.equal(results.length,12);
for (const r of results) {
  assert(r.digits>0 && r.segments>0 && r.maxEdge<1 && r.maxShift<1);
  assert.equal(r.weights,"400,500,600");
  assert.match(r.families,/^jakarta$/i);
  assert.deepEqual(r.issues,[]);
}
