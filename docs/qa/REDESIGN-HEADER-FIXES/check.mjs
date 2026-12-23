// Read-only local browser check. No orders or customer details are submitted.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { origin, localOnly } from "../REDESIGN-CARD/loopback.mjs";

const heights = {320:568,360:800,390:844,430:932,768:1024,820:1180,844:390,1024:768,1440:900};
const [phase = "check", browser = "chromium", language, only] = process.argv.slice(2);
const before = phase === "before";
const engine = {chromium, webkit}[browser];
const folder = fileURLToPath(new URL(".",import.meta.url));
const b = await engine.launch();
const term = "chap chap";
async function run(width,lang) {
  const mobile = width < 1024;
  const p = await b.newPage({viewport:{width,height:heights[width]},hasTouch:mobile,isMobile:mobile||engine===webkit&&width===1024,
    serviceWorkers:"block",reducedMotion:"no-preference"});
  await localOnly(p,engine);
  p.setDefaultTimeout(9000);
  const prefix = lang==="sw"?"/sw":"";
  const to = path => origin+prefix+path;
  const input = p.locator(".showroom-header-search input");
  const trigger = p.locator(".nav-search-trigger");
  const action = id => p.locator('[data-qa-anchor="'+id+'"]:visible').first();
  const bar = p.locator(".showroom-header");
  const panel = p.locator(".nav-search-surface");
  const cartTerm = async()=>input.inputValue();
  const save = async (el,name) => {
    if (browser==="chromium" && ["before","after"].includes(phase))
      await el.screenshot({path:folder+phase+"-"+name+"-"+width+"-"+lang+".png"});
  };
  const log = (step,details) => console.log(width,lang,step,JSON.stringify(details));
  const check = (ok,message) => { if(!ok && !before) throw Error(message); };
  const go = async path => {
    await p.goto(to(path),{waitUntil:"domcontentloaded",timeout:30000});
    await bar.waitFor({state:"attached"});
    await p.evaluate(()=>document.fonts.ready);
    await p.waitForTimeout(460);
  };
  p.on("console",m=>{
    if(m.type()==="error" && /hydration|did not match|Minified React/i.test(m.text())) {
      log("hydration",m.text().slice(0,130)); process.exitCode=1;
    }
  });
  await p.addInitScript(lang=>{
    if(location.protocol==="about:") return;
    localStorage.setItem("jojo-usafi.locale.v1",lang);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
    if (!localStorage.getItem("jojo-usafi.cart.v1"))
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A06",quantity:1}]));
    window.shifts=[]; window.samples=[];
    if(PerformanceObserver.supportedEntryTypes.includes("layout-shift")) {
      new PerformanceObserver(list=>{
        for(const e of list.getEntries()) if(!e.hadRecentInput) window.shifts.push([e.value,e.sources.map(s=>[s.node?.className?.toString()?.slice(0,50),s.previousRect.x,s.previousRect.y,s.currentRect.x,s.currentRect.y])]);
      }).observe({type:"layout-shift",buffered:true});
    }
    function sample(){
      const el=document.querySelector(".showroom-header-search input");
      if(el) {
        const r=el.getBoundingClientRect();
        const current=[location.pathname+location.search,el.value,r.x,r.y,r.width,document.fonts.status];
        if(String(current)!==String(window.samples.at(-1))) window.samples.push(current);
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  },lang);
  const lock = async expected=>{
    await p.waitForFunction(state=>(document.documentElement.style.overflow==="hidden")===state,expected);
    if(!expected) return;
    const y=await p.evaluate(()=>scrollY);
    if(engine===chromium) await p.mouse.wheel(0,360);
    await p.waitForTimeout(150);
    assert.equal(await p.evaluate(()=>scrollY),y);
  };
  const targets = async () => p.locator(".search-pill").evaluate(el=>[...el.querySelectorAll("input,button")].map(n=>{
    const r=n.getBoundingClientRect();
    return [r.width,r.height];
  }));
  try {
    await go(lang==="sw"?"":"/");
    const triggerSize = await trigger.evaluate(el=>{
      const s=el.querySelector("span");
      const c=getComputedStyle(s);
      const canvas=document.createElement("canvas").getContext("2d");
      canvas.font=c.font;
      return [s.clientWidth,s.scrollWidth,Math.ceil(canvas.measureText(s.textContent).width),s.textContent];
    });
    log("placeholder",triggerSize);
    check(!mobile || triggerSize[0]>=triggerSize[1],"placeholder clipped");
    if(width===1024 || width===1440) log("Home",await p.evaluate(()=>[window.shifts,window.samples]));
    if((width===360||width===320||width===1024) && lang==="en") await save(bar,"home");
    if(engine===chromium && !mobile) {
      const dx=await p.evaluate(()=>Math.max(...window.samples.map(s=>s[2]))-Math.min(...window.samples.map(s=>s[2])));
      check(dx<=.5,"header search moved "+dx);
    }
    if(mobile) {await trigger.click(); await panel.waitFor(); await lock(true);}
    await input.fill(term);
    if(mobile) {
      const rows=p.locator(".quick-product");
      await rows.first().waitFor();
      await p.waitForTimeout(350);
      const details=await rows.evaluateAll(rows=>rows.map(row=>{
        const name=row.querySelector("strong");
        const price=row.querySelector(".nav-price").getBoundingClientRect();
        const buy=row.querySelector(".quick-buy").getBoundingClientRect();
        const r=name.getBoundingClientRect();
        return [name.innerText,name.scrollWidth-name.clientWidth,name.scrollHeight-name.clientHeight,
          Math.abs((price.top+price.bottom-buy.top-buy.bottom)/2),price.right-buy.left,r.bottom-buy.top];
      }));
      log("names",details);
      check(details.length===4 && details.every(([,x,y,dy,gap,bottom])=>x<=0&&y<=0&&dy<=.5&&gap<=0&&(width>=540||bottom<=0)),"result overlap");
      const dims=await targets();
      log("sheet",dims);
      check(dims.length===2 && dims.flat().every(n=>n>=44),"sheet target");
      if(width===320&&lang==="en" || width===390&&lang==="sw") await save(panel,"results");
      await rows.locator("[data-open] > button:enabled").first().click();
      await p.locator(".quick-product [data-open=true]").first().waitFor();
      await p.goBack();
      await panel.waitFor({state:"hidden"});
      await lock(false);
    } else {
      await p.locator(".search-categories a").first().waitFor();
      await input.press("Escape");
    }
    await p.waitForTimeout(180);
    const dismissed = await cartTerm();
    await action("cart").click();
    const view=p.locator('.slide-over-panel a[href$="/cart"]:visible').first();
    await view.click();
    await p.waitForURL(to("/cart"));
    await lock(false);
    const next=p.locator('a[href$="/checkout"]:visible').first();
    await next.waitFor();
    const cart=await cartTerm();
    if(width===768&&lang==="en") await save(bar,"cart");
    // Exercise the existing receipt screen with tab-only test data. No order is placed.
    await p.evaluate(()=>{
      sessionStorage.setItem("jojo-usafi.receipt.v1",JSON.stringify({order:{
        orderNumber:"HEADER-FIXTURE",items:[],subtotalTzs:0,totalTzs:0,deliveryFeeTzs:0,
        address:"",zoneName:"",paymentPreference:"cash_on_delivery"},name:"Local fixture",phone:"test"}));
      const push = history.pushState;
      history.pushState = function(state,unused,url) {
        if(String(url).endsWith("/checkout")) url+="#received";
        return push.call(this,state,unused,url);
      };
    });
    await next.click();
    await p.locator("[data-qa-anchor=checkout-confirmation]").waitFor();
    await p.waitForTimeout(480);
    const checkout=await cartTerm();
    log("dismiss-cart-checkout",[dismissed,cart,checkout,await targets()]);
    if(width===844&&lang==="sw" || width===768&&lang==="en") await save(bar,"receipt");
    check(!dismissed&&!cart&&!checkout,"stale draft");
    if(width>=768 && mobile) check((await targets())[0][1]>=44,"Checkout input too short");
    if(width>=768 && mobile){
      await input.click();
      await panel.waitFor();
      await input.fill("test");
      const sizes=await targets();
      check(sizes.length===2 && sizes.flat().every(n=>n>=44),"small clear button");
      await p.locator(".search-pill button").click();
      await p.goBack();
      await lock(false);
    }
    await go("/checkout");
    check(!(await cartTerm()),"unexpected checkout query");
    await go("/shop?q=chap%20chap");
    log("deep",await p.evaluate(()=>window.samples));
    if(before) return;
    const deep = await p.evaluate(()=>window.samples);
    assert.ok(deep.length && deep.every(s=>s[1]===term),"wrong query during initial load");
    const expectTerm = async value => {
      await p.waitForFunction(v=>document.querySelector(".showroom-header-search input")?.value===v,value);
      if(mobile) assert.equal(await trigger.innerText(),value||await input.getAttribute("placeholder"));
    };
    await expectTerm(term);
    await action("menu").click();
    await p.locator("dialog[open] .slide-over-panel nav").first().waitFor();
    await lock(true);
    await p.goBack();
    await lock(false);
    await expectTerm(term);
    if(mobile) {
      await trigger.click();
      await panel.waitFor();
      await input.fill("multix");
      await p.locator(".quick-product").first().waitFor();
      await p.goBack();
      await lock(false);
    } else {
      await input.fill("multix");
      await input.press("Escape");
    }
    await expectTerm(term);
    await action("cart").click();
    await view.click();
    await p.waitForURL(to("/cart"));
    await lock(false);
    await expectTerm("");
    const cartFrames=await p.evaluate(()=>window.samples.filter(s=>s[0].endsWith("/cart")));
    check(cartFrames.every(s=>!s[1]),"draft visible on Cart");
    await p.evaluate(()=>{ window.samples=[]; });
    await p.goBack();
    await p.waitForURL(url=>url.pathname===prefix+"/shop" && url.searchParams.get("q")===term);
    await expectTerm(term);
    await p.waitForTimeout(150);
    const back=await p.evaluate(()=>window.samples);
    log("back",back);
    check(back.some(([route])=>route.includes("/shop?")) && back.every(([route,value])=>!route.includes("/shop?")||value===term),"wrong Back frame");
    if(mobile) await trigger.click();
    await input.fill("multix");
    await input.press("Enter");
    await p.waitForURL(url=>url.searchParams.get("q")==="multix");
    await lock(false);
    await expectTerm("multix");
    if(mobile) await trigger.click();
    await p.locator(".search-pill button").click();
    assert.equal(await input.inputValue(),"");
    if(mobile) await input.press("Enter");
    await p.waitForURL(url=>url.pathname===prefix+"/shop" && !url.searchParams.has("q"));
    await lock(false);
    await expectTerm("");
    log("PASS","search, menu, receipt, Back, clear, scroll lock");

  }catch(e){
    console.error("FAIL",width,lang,e.message.slice(0,450));
    await p.screenshot({path:"tmp/header23/"+phase+browser+lang+width+".png"});
    process.exitCode=1;
  }finally{await p.close()}
}
try{
  for (const lang of language?[language]:["en","sw"]) {
    for(const width of only?only.split(",").map(Number):Object.keys(heights).map(Number)) await run(width,lang);
  }
}finally{await b.close()}
