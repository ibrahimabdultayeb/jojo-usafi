import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const origin = "http://127.0.0.3:3001";
const phase = process.argv[2];
const baseline = phase === "before";
const browser = await chromium.launch();
async function inspect(width, lang) {
  const id = [phase,lang,width].join("-");
  const p = await browser.newPage({viewport:{width,height:width===390?844:900}});
  p.setDefaultTimeout(6000);
  await p.route("**/*", r => [origin,"http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin) ? r.continue() : r.abort());
  const l = s => p.locator(s);
  const anchor = name => l('[data-qa-anchor="'+name+'"]');
  const wait = ms => p.waitForTimeout(ms);
  const dialog = l("dialog.slide-over[open]");
  const close = dialog.locator(".drawer-close");
  const categories = dialog.locator("nav .animated-list");
  const links = categories.locator("a");
  const bg = el => el.evaluate(e=>getComputedStyle(e).backgroundColor);
  const fits = el => el.evaluate(e=>e.scrollWidth<=e.clientWidth);
  const shot = async name => {
    assert(await fits(l("html")));
    if(width===768 || phase==="recheck") return;
    const path = fileURLToPath(new URL(id+"-"+name+".jpg",import.meta.url));
    for(const quality of [66,48,32]){
      if((await p.screenshot({path,quality})).length<150000)return;
    }
    throw Error("Oversize "+name);
  };
  async function frames(el,name){
    const animations = await el.evaluateHandle(e=>e.getAnimations({subtree:true}).filter(a=>a.playState==="running" && a.effect.getTiming().duration<1000));
    for(const [i,time] of [0,.5,1].entries()){
      await animations.evaluate((list,f)=>list.forEach(a=>{a.pause();a.currentTime=a.effect.getComputedTiming().endTime*f}),time);
      await shot(name+"-"+i);
    }
    await animations.evaluate(list=>list.forEach(a=>a.finish()));
    await wait(80);
    return animations.evaluate(list=>list.length);
  }
  try{
    await p.addInitScript(value=>{if(!localStorage.getItem("jojo-usafi.locale.v1"))localStorage.setItem("jojo-usafi.locale.v1",value)},lang);
    await p.goto(origin+(lang==="en"?"/":"/sw"));
    await wait(650);
    const menu=anchor("menu");
    const rest=await bg(menu);
    await shot("08-rest");
    await menu.hover();
    await frames(menu,"08-hover");
    console.log(id,"menu",rest,await bg(menu));
    if(!baseline)assert(rest!==await bg(menu) && rest!==await bg(anchor("cart")));
    if(width<768)await anchor("search-toggle").click();
    else await l("header input[type=search]").click();
    const results=l(".search-categories .animated-list");
    await results.waitFor();
    await wait(35);
    const excess=()=>results.evaluate(e=>e.scrollHeight-e.clientHeight);
    const opening=await excess();
    await frames(results,"07");
    await wait(550);
    console.log(id,"search excess",opening,await excess());
    if(!baseline){assert.equal(opening,0);assert.equal(await excess(),0)}
    await p.setViewportSize({width,height:440});
    await results.evaluate(e=>e.scrollTop=1000);
    assert(await results.evaluate(e=>e.scrollTop>0));
    await p.keyboard.press("Escape");
    await p.setViewportSize({width,height:width===390?844:900});
    await menu.click();
    await close.waitFor();
    await wait(1550);
    await shot("menu");
    const language=dialog.locator("[aria-pressed=true]").locator("..");
    console.log(id,"labels",JSON.stringify(await links.allTextContents()));
    if(!baseline){
      assert.equal(await dialog.locator("a.showroom-logo").getAttribute("href"),lang==="en"?"/":"/sw");
      console.log(id,"backgrounds",await bg(categories.locator("..")),await bg(language.locator("..")));
      assert.notEqual(await bg(categories.locator("..")),await bg(language.locator("..")));
    }
    const last=links.last();
    await last.hover();
    const enter=await frames(last,"15-enter");
    await wait(250);
    console.log(id,"grid fits",await fits(categories));
    await p.mouse.move(2,2);
    const leave=await frames(last,"15-leave");
    if(!baseline){
      assert(enter && leave);
      for(const a of await links.all()){
        await a.hover();
        assert(await fits(categories) && await fits(dialog.locator("nav")));
        assert(await a.evaluate(e=>getComputedStyle(e.lastElementChild).textDecorationLine==="underline" && getComputedStyle(e).backgroundColor==="rgba(0, 0, 0, 0)"));
      }
      await p.keyboard.press("Tab");
      await last.focus();
      assert(await last.evaluate(e=>e.matches(":focus-visible") && getComputedStyle(e.lastElementChild).textDecorationLine==="underline"));
    }
    await language.scrollIntoViewIfNeeded();
    await shot("16-start");
    await dialog.locator("[aria-pressed=false]").click();
    await p.waitForURL(origin+(lang==="en"?"/sw":"/"));
    await wait(1500);
    await shot("16-end");
    console.log(id,"restored",await dialog.count());
    if(!baseline){
      assert(await dialog.locator("[aria-pressed=true]").evaluate(e=>e===document.activeElement));
      await p.keyboard.press("Escape");
      await dialog.waitFor({state:"hidden"});
      assert(await menu.evaluate(e=>document.activeElement===e));
      await p.reload();await wait(600);
      assert.equal(await dialog.count(),0);
    }
    await anchor("cart").click();
    await close.waitFor();await wait(1250);
    await close.hover();
    await shot("19-0");
    await p.mouse.down();
    const shadow=await close.evaluate(e=>getComputedStyle(e).boxShadow);
    console.log(id,"pressed",shadow);
    await shot("19-1");
    if(!baseline)assert(!shadow.includes("inset"));
    await p.mouse.up();await dialog.waitFor({state:"hidden"});
    await shot("19-2");
    if(!baseline){
      if(width===390){
        const session=await p.context().newCDPSession(p);
        const tap=async el=>{
          const {x,y,width,height}=await el.boundingBox();
          await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x+width/2,y:y+height/2}]});
          await wait(100);
          await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
        };
        await tap(anchor("cart"));
        await close.waitFor();await wait(1050);
        await close.evaluate(e=>e.addEventListener("pointerdown",()=>{
          requestAnimationFrame(()=>{
            const style=getComputedStyle(e);
            e.dataset.touchRing=String(style.boxShadow.includes("inset") || style.outlineStyle!=="none");
          });
        },{once:true}));
        await tap(close);
        await wait(80);
        assert.equal(await close.getAttribute("data-touch-ring"),"false");
        await dialog.waitFor({state:"hidden"});
        console.log(id,"touch close passed");
      }
      await p.emulateMedia({reducedMotion:"reduce"});
      await anchor("cart").focus();await p.keyboard.press("Enter");
      await close.waitFor();
      assert(await close.evaluate(e=>e.matches(":focus-visible") && getComputedStyle(e).outlineStyle!=="none"));
      await p.keyboard.press("Escape");await dialog.waitFor({state:"hidden"});
      await menu.click();await links.first().hover();
      assert.equal(await links.first().locator("svg").first().evaluate(e=>e.getAnimations({subtree:true}).length),0);
      await dialog.locator("a.showroom-logo").click();await dialog.waitFor({state:"hidden"});
    }
    console.log(id,"DONE");
  }catch(e){console.error(id,e.message.slice(0,260),e.stack.split("\n").find(x=>x.includes("inspect")));process.exitCode=1}
  finally{await p.close()}
}
try{
  for(const lang of baseline?["en"]:["en","sw"])
    await Promise.all((baseline?[390,1440]:[390,768,1440]).map(width=>inspect(width,lang)));
}finally{await browser.close()}
