import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const origin = "http://127.0.0.3:3001";
const phase = process.argv[2];
assert(["before","after","recheck"].includes(phase));
const before = phase==="before";
const browser = await chromium.launch();
const names = ["multix","ozone","softi"];
async function check(width,lang){
  const id = [phase,lang,width].join("-");
  const save = phase!=="recheck" && [390,1440].includes(width);
  const p = await browser.newPage({viewport:{width,height:width<900?1250:1080}});
  const l = s=>p.locator(s);
  const scene = l(".showroom-scene");
  const links = l(".showroom-stand-product");
  const wait = ms=>p.waitForTimeout(ms);
  p.setDefaultTimeout(8000);
  const shot = async (name,menu=false)=>{
    if(!save)return;
    const path=fileURLToPath(new URL(id+"-"+name+".jpg",import.meta.url));
    const box=await scene.boundingBox();
    const clip=menu?undefined:{x:0,y:Math.round(box.y),width,height:Math.floor(box.height)};
    for(const quality of [76,60,46,34]){
      if((await p.screenshot({path,clip,quality})).length<150000)return;
    }
    throw Error("size "+name);
  };
  const frames=async(link,name)=>{
    const animations=await link.evaluateHandle(e=>e.getAnimations({subtree:true}).filter(a=>a.playState==="running"));
    const metadata=await animations.evaluate(list=>list.map(a=>a.transitionProperty||a.animationName));
    if(!before){
      assert(metadata.includes("clip-path"),name+JSON.stringify(metadata));
      assert(metadata.some(x=>x.includes(name.endsWith("enter")?"enter":"leave")),JSON.stringify(metadata));
    }
    for(const [index,f] of [0,0.5,1].entries()){
      await animations.evaluate((list,f)=>list.forEach(a=>{a.pause();a.currentTime=a.effect.getComputedTiming().endTime*f}),f);
      await shot(name+"-"+index);
    }
    await animations.evaluate(list=>list.forEach(a=>a.finish()));
    await wait(60);
  };
  try{
    await p.addInitScript(lang=>localStorage.setItem("jojo-usafi.locale.v1",lang),lang);
    await p.route("**/*",r=>[origin,"http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
    await p.goto(origin+(lang==="en"?"/":"/sw"));
    await links.first().waitFor();
    await wait(1300);
    assert.equal(await links.count(),3);
    await p.evaluate(()=>document.fonts.ready);
    await wait(1400);
    await l('[data-qa-anchor="menu"]').click();
    const categories=l("dialog[open] nav .animated-list a");
    await categories.first().waitFor();await wait(1530);
    const labels=await categories.allTextContents();
    console.log(id,"menu",labels.join(", "));
    await shot("11-menu",true);
    assert(labels.length && labels.every(t=>t.split(/\s+/).every(word=>word[0]===word[0].toUpperCase())));
    await p.keyboard.press("Escape");
    await l("dialog[open]").waitFor({state:"hidden"});
    await scene.scrollIntoViewIfNeeded();
    await p.mouse.move(2,2);
    await wait(600);
    const positions=()=>links.evaluateAll(ls=>ls.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}));
    const initial=await positions();
    console.log(id,"products",JSON.stringify(initial));
    await shot("rest");
    for(const [i,name] of names.entries()){
      const link=links.nth(i),cue=link.locator(".showroom-stand-cue"),label=cue.locator("span");
      const text=lang==="en"?"View Product":"Tazama Bidhaa";
      assert.equal(await label.innerText(),text);
      assert((await link.getAttribute("aria-label")).startsWith(text));
      const rest=await cue.evaluate(e=>{
        const r=e.getBoundingClientRect(),s=e.querySelector("svg").getBoundingClientRect();
        return [r.width,r.height,r.right-s.x-s.width/2,s.y+s.height/2-r.y,getComputedStyle(e).clipPath, getComputedStyle(e.querySelector("span")).opacity];
      });
      if(before)console.log(id,name,"rest",rest.slice(0,4).join(","));
      else{
        assert(Math.abs(rest[2]-rest[1]/2)<0.6 && Math.abs(rest[3]-rest[1]/2)<0.6,JSON.stringify(rest));
        assert.equal(rest[5],"0");
        assert(rest[4].startsWith("inset("));
      }
      await link.hover();
      await frames(link,name+"-enter");
      if(!before){
        assert.equal(await label.evaluate(e=>getComputedStyle(e).opacity),"1");
        assert.deepEqual(await positions(),initial);
        const conflicts=await cue.evaluate(e=>{
          const r=e.getBoundingClientRect();
          const overlaps=el=>{
            const s=el.getBoundingClientRect();
            return r.left<s.right && r.right>s.left && r.top<s.bottom && r.bottom>s.top;
          };
          return [r.left<0||r.right>document.documentElement.clientWidth,
            ...Array.from(document.querySelectorAll(".showroom-stand-product img,.showroom-hero-copy")).map(overlaps)];
        });
        assert(!conflicts.some(Boolean),name+" overlap "+JSON.stringify(conflicts)+" "+JSON.stringify(await cue.boundingBox()));
        const s=await cue.locator("svg").boundingBox();
        await p.mouse.move(s.x+s.width/2,s.y+s.height/2);
        assert(await link.evaluate(e=>e.matches(":hover")));
      }
      await p.mouse.move(2,2);
      await frames(link,name+"-leave");
      if(!before){
        const cap=await cue.locator("svg").boundingBox();
        await p.mouse.move(cap.x+cap.width/2,cap.y+cap.height/2);
        await wait(400);
        assert.equal(await label.evaluate(e=>getComputedStyle(e).opacity),"1");
        await p.mouse.move(2,2);await wait(400);
      }
      await link.focus({preventScroll:true});
      await p.keyboard.press("Shift+Tab");
      await p.keyboard.press("Tab");
      assert(await link.evaluate(e=>e===document.activeElement));
      await wait(440);
      assert(await link.evaluate(e=>e.matches(":focus-visible") && getComputedStyle(e).outlineStyle!=="none"));
      if(!before)assert.equal(await label.evaluate(e=>getComputedStyle(e).opacity),"1");
      await shot(name+"-focus");
      await link.evaluate(e=>e.blur());
      await wait(400);
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    if(!before){
      // A fresh document isolates this check from paused frame-capture animations.
      await p.emulateMedia({reducedMotion:"reduce"});
      await p.reload();await wait(1200);
      assert(await p.evaluate(()=>matchMedia("(prefers-reduced-motion: reduce)").matches));
      for(const a of await links.all()){
        await a.hover();
        // Chromium may report scrollbar-color on the shadow and hit-area
        // pseudo-elements. Neither has a scrollbar. Check every cue animation.
        const motion=await a.evaluate(e=>e.getAnimations({subtree:true})
          .filter(anim=>!(anim.effect.pseudoElement && anim.transitionProperty==="scrollbar-color"))
          .map(anim=>anim.transitionProperty||anim.animationName||"other"));
        assert.deepEqual(motion,[]);
        assert.equal(await a.locator(".showroom-stand-cue span").evaluate(e=>getComputedStyle(e).opacity),"1");
      }
    }
    console.log(id,"PASS");
  }catch(e){console.error(id,e.message.slice(0,320),e.stack.split("\n").find(x=>x.includes("check.mjs:")));process.exitCode=1}
  finally{await p.close()}
}
async function touch(lang,width){
  const p=await browser.newPage({hasTouch:true,viewport:{width,height:1250},isMobile:true});
  p.setDefaultTimeout(9000);
  await p.addInitScript(lang=>localStorage.setItem("jojo-usafi.locale.v1",lang),lang);
  await p.route("**/*",r=>[origin,"http://127.0.0.1:54321"].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
  try{
    for(const name of names){
      await p.goto(origin+(lang==="en"?"/":"/sw"));
      await p.waitForTimeout(1100);
      assert(await p.evaluate(()=>matchMedia("(hover: none)").matches));
      const a=p.locator(".showroom-stand-"+name);
      const href=await a.getAttribute("href");
      const product=(await a.getAttribute("aria-label")).split(" · ")[1];
      assert(product);
      assert(href.startsWith((lang==="en"?"":"/sw")+"/product/"+name+"-"));
      assert(await a.locator(".showroom-stand-cue span").evaluate(e=>getComputedStyle(e).opacity==="0"));
      const s=await a.locator("svg").boundingBox();
      await p.touchscreen.tap(s.x+s.width/2,s.y+s.height/2);
      await p.waitForURL(origin+href);
      await p.locator("h1").filter({hasText:product}).first().waitFor();
      console.log(phase,lang,width,"tap",name,href);
    }
  }finally{await p.close()}
}
try{
  for(const lang of ["en","sw"])await Promise.all([390,768,1440,1920].map(w=>check(w,lang)));
  if(!before)for(const lang of ['en','sw'])await Promise.all([390,768,1440,1920].map(w=>touch(lang,w)));
}finally{await browser.close()}
