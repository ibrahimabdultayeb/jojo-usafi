import assert from "node:assert/strict";
import {combo,load,menu,openPage,run,save} from "./local.mjs";

// Measure stable neighbours and the chip's layout slot. The label, pill,
// chevron, filter chips and the requested result rows are meant to change.
const trace=[];
async function start(trigger) {
  await trigger.evaluate(button=>{
    const nodes=Array.from(document.querySelectorAll([
      "h1",".glide-select","[data-admin-toolbar] input[type=search]","[data-page-bar]",
      "[data-admin-toolbar] button[aria-haspopup=dialog]","[data-admin-toolbar] [role=radiogroup]",
      "[data-goal-editor] input","[data-goal-editor] button[type=submit]","#report input",
      "#report textarea","#report button[type=submit]","[role=dialog] h2",
    ].join(","))).filter(n=>n.getClientRects().length && n.getBoundingClientRect().width);
    const anchors=nodes.map(n=>n.classList.contains("glide-select")
      ? n.querySelector("button").ariaLabel : n.name || n.getAttribute("data-page-bar")!==null && "page bar" || n.localName);
    const coords=()=>nodes.map(n=>{
      const r=n.getBoundingClientRect();
      return [r.x,r.y,r.width,r.height];
    });
    const before=coords();
    const frames=[];
    const time=performance.now();
    let raf;
    function frame(){
      const deltas=coords().map((row,i)=>Math.max(...row.map((v,j)=>Math.abs(v-before[i][j]))));
      const max=Math.max(...deltas);
      const popup=document.querySelector(".glide-select__menu");
      const pill=popup?.querySelector(".glide-select__pill");
      frames.push([Math.round(performance.now()-time),max,max?anchors[deltas.indexOf(max)]:"",
        popup?+Number(getComputedStyle(popup).opacity).toFixed(3):null,
        pill?+new DOMMatrix(getComputedStyle(pill).transform).m42.toFixed(2):null]);
      raf=requestAnimationFrame(frame);
    }
    frame();
    window.stopGlideTrace=()=>{
      cancelAnimationFrame(raf);
      return {anchors,frames,max:Math.max(...frames.map(f=>f[1])),focused:document.activeElement===button};
    };
  });
}
async function sample(page,trigger,key,option,width,lang,reduced) {
  await page.mouse.move(1,1);
  await trigger.evaluate(el=>el.focus({preventScroll:true}));
  await start(trigger);
  await page.keyboard.press("Enter");
  const popup=page.locator(menu);
  await popup.waitFor();
  const style=await popup.evaluate(el=>({
    menu:getComputedStyle(el).animationName==="none" ? "0s" : getComputedStyle(el).animationDuration,
    pill:getComputedStyle(el.querySelector(".glide-select__pill")).transitionDuration,
    radius:parseInt(getComputedStyle(el).borderRadius),
    row:parseInt(getComputedStyle(el.querySelector("[role=option]")).borderRadius),
    side:el.dataset.side,
  }));
  assert.equal(style.radius-style.row,4);
  assert.equal(style.menu,reduced?"0s":"0.18s");
  await page.waitForTimeout(240);
  const row=popup.locator('[role=option]').nth(option);
  const label=await row.locator(".glide-select__name").innerText();
  await row.hover();
  await page.waitForTimeout(260);
  const pill=await popup.locator(".glide-select__pill").boundingBox();
  const target=await row.boundingBox();
  assert(Math.abs(pill.y-target.y)<1 && Math.abs(pill.height-target.height)<1,key+" pill");
  await row.click();
  await page.locator(".glide-select__menu").waitFor({state:"detached"});
  await page.waitForTimeout(590);
  const reading=await page.evaluate(()=>window.stopGlideTrace());
  const choice=await trigger.locator(".glide-select__label").innerText();
  assert.equal(choice,label);
  assert(reading.anchors.length>=3 && reading.frames.length>8);
  if(reduced) assert(!reading.frames.some(f=>f[3]>0 && f[3]<1));
  trace.push({key,width,lang,reduced,choice,style,...reading});
  console.log(key,width,lang,reduced,reading.max,reading.frames.find(f=>f[1]>0)?.[2]??"-");
}
await run(async browser=>{
  for(const [width,lang,reduced] of [[390,"sw",false],[1440,"en",false],[390,"en",true],[1440,"sw",true]]){
    const page=await openPage(browser,"owner",width,reduced);
    const check=(button,key,n)=>sample(page,button,key,n,width,lang,reduced);
    await load(page,"orders",lang);
    const controls=page.locator(combo);
    await check(controls.nth(0),"per",3);
    assert.equal(new URL(page.url()).searchParams.get("per"),"100");
    assert.equal(await page.evaluate(()=>localStorage.getItem("admin.per:orders")),"100");
    await check(controls.nth(2),"payment",1);
    assert.equal(new URL(page.url()).searchParams.get("payment"),"unpaid");
    await load(page,"products",lang);
    if(width===390){
      await page.locator("[data-admin-toolbar] button[aria-haspopup=dialog]:visible").click();
      await page.waitForTimeout(450);
    }
    await check(page.locator("button[id$=category]:visible"),"category",1);
    assert(new URL(page.url()).searchParams.has("category"));
    await check(page.locator("button[id$=sort]:visible"),"sort",1);
    assert.equal(new URL(page.url()).searchParams.get("sort"),"name");
    await load(page,"goals",lang);
    await check(controls.nth(0),"metric",2);
    await check(controls.nth(1),"startsOn",0);
    await page.context().close();
    const shop=await openPage(browser,"shop",width,reduced);
    await load(shop,"contact",lang);
    await sample(shop,shop.locator(combo),"kind",3,width,lang,reduced);
    await shop.context().close();
  }
  save("frames.json",{columns:["ms","max change in px","anchor if changed","menu opacity","pill y"],trace});
  assert.equal(trace.length,28);
  assert(trace.every(s=>s.max===0 && s.focused));
});
