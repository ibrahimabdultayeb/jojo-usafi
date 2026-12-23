// Local-only integration of compact categories and the shared quantity pill.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { origin, db, key, path } from "../REDESIGN-PAYLOAD/measure.mjs";

const sizes=[[320,568],[360,800],[390,844],[430,932],[820,1180],[1180,820]];
const trigger=(p,id)=>p.locator('[data-qa-anchor="'+id+'"]:visible').first();
const rows=".mobile-results .quick-product";
const quantity=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??"[]").reduce((n,l)=>n+l.quantity,0),key);

async function load(browser,width,height,lang) {
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:"block"});
  p.setDefaultTimeout(12000);
  p.on("pageerror",e=>{ console.error(width,lang,e.message.slice(0,180)); process.exitCode=1; });
  await p.route("**/*",async r=>{
    if(![origin,db].includes(new URL(r.request().url()).origin)) return r.abort();
    if(browser.browserType()===webkit && r.request().resourceType()==="document") {
      // Same loopback HTTP exception as check.mjs. No production policy changes.
      const response=await r.fetch({maxRedirects:0});
      const headers=response.headers(), name="content-security-policy";
      if(headers[name]) headers[name]=headers[name].replace(/upgrade-insecure-requests;?/g,"");
      return r.fulfill({response,headers});
    }
    return r.continue();
  });
  await p.addInitScript(lang=>localStorage.setItem("jojo-usafi.locale.v1",lang),lang);
  await p.goto(path(lang,"/"),{waitUntil:"domcontentloaded"});
  await p.waitForFunction(()=>sessionStorage.getItem("jojo-usafi.locale.applied.v1"));
  await p.evaluate(()=>document.fonts.ready);
  return p;
}

async function screenshot(p,name) {
  if(!process.env.SAVE_NAV_TILES || !name) return;
  const root=new URL("./",import.meta.url);
  await sharp(await p.screenshot()).webp({quality:92}).toFile(fileURLToPath(new URL(name+".webp",root)));
}

async function boxes(p) {
  return p.locator(rows).evaluateAll(list=>list.map(row=>{
    const rect=row.getBoundingClientRect();
    const pick=s=>row.querySelector(s).getBoundingClientRect();
    const title=pick("a > span:nth-child(2)"), price=pick(".nav-price"), control=pick(".quick-buy");
    const hit=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    if(hit(title,control)||hit(price,control)||hit(title,price)||price.right>rect.right+1||
        control.right>rect.right+1||row.scrollWidth>row.clientWidth+1||control.height<44)
      throw Error("Overlapping or clipped search row: "+row.innerText);
    return [rect.height,...[title,price,control].flatMap(r=>[r.x-rect.x,r.y-rect.y,r.width,r.height])];
  }));
}

async function press(p,locator,keyboard) {
  if(!keyboard) return locator.tap();
  await locator.focus();
  assert.ok(await locator.evaluate(el=>document.activeElement===el));
  await p.keyboard.press("Enter");
}

async function stepper(p,keyboard,shot) {
  const first=p.locator(rows).first();
  const plus=first.locator(".quick-buy [data-open] > button");
  const minus=first.locator(".quick-buy [data-open] > div > button");
  const pill=first.locator(".quick-buy [data-open]");
  await first.waitFor();
  assert.equal(await p.locator(rows).count(),4);
  const before=await boxes(p);
  const initial=await pill.elementHandle();
  if(keyboard) {
    await p.locator(".nav-search-surface input").focus();
    await p.keyboard.press("ArrowDown");
    await p.keyboard.press("ArrowDown");
    assert.ok(await plus.evaluate(el=>el===document.activeElement),"Skip inert removal");
  }
  for(const n of [1,2,1,0]) {
    await press(p,n>await quantity(p)?plus:minus,keyboard);
    await p.waitForFunction(([key,n])=>JSON.parse(localStorage.getItem(key)).reduce((s,l)=>s+l.quantity,0)===n,[key,n]);
    await p.waitForTimeout(keyboard?60:360);
    assert.equal(await pill.getAttribute("data-open"),String(n>0));
    assert.equal(await initial.evaluate(el=>el.isConnected),true);
    assert.deepEqual(await boxes(p),before);
    if(n===2) await screenshot(p,shot);
    if(keyboard) assert.equal(await pill.evaluate(el=>getComputedStyle(el).transitionDuration),"0s");
  }
  if (keyboard) assert.ok(await plus.evaluate(el=>el===document.activeElement),"Focus after remove");
  return before.map(b=>b[0]);
}

async function category(p,lang,menu,keyboard,shot) {
  const panel=menu?".slide-over-panel":".mobile-results";
  const tiles=p.locator(panel+" .nav-categories [data-category-tile][data-size=compact]");
  await tiles.first().waitFor();
  assert.equal(await tiles.count(),6);
  if(menu) {
    await p.locator(keyboard?"dialog[data-instant] .slide-over-panel":".slide-over-panel[data-settled]").waitFor();
    assert.ok(await tiles.first().evaluate(el=>!!el.closest("[data-drawer-item]")));
    await p.waitForTimeout(keyboard?50:670);
    await screenshot(p,shot);
  }
  const tile=tiles.nth(menu?0:1);
  if(!menu && shot) {
    await p.locator(panel).evaluate(el=>{el.scrollTop=el.scrollHeight});
    await p.waitForTimeout(620);
    await screenshot(p,shot);
  }
  await tile.scrollIntoViewIfNeeded();
  const url=new URL(await tile.getAttribute("href"),origin).href;
  assert.ok(url.startsWith(path(lang,"/shop")+"?"));
  await tile.evaluate(el=>{
    window.tileRuns={played:0,started:0};
    const arrow=el.querySelector("[data-arrow-swap]");
    new MutationObserver(records=>{
      window.tileRuns.played+=records.filter(m=>m.oldValue===null).length;
    }).observe(arrow,{attributes:true,attributeOldValue:true,attributeFilter:["data-playing"]});
    arrow.addEventListener("animationstart",()=>window.tileRuns.started++);
  });
  const length=await p.evaluate(()=>history.length);
  await press(p,tile,keyboard);
  await p.waitForURL(url);
  await p.waitForFunction(()=>!history.state?.jojoPanel&&!document.querySelector('dialog[open],form[aria-modal]')&&document.documentElement.style.overflowY!=="hidden");
  await p.locator(panel).waitFor({state:"detached"});
  const runs=await p.evaluate(()=>window.tileRuns);
  console.log("Arrow",lang,menu?"menu":"search",keyboard?"keyboard reduced":"tap",runs);
  assert.equal(runs.played,keyboard?0:1,JSON.stringify(runs));
  assert.equal(runs.started,keyboard?0:1);
  assert.equal(await p.evaluate(()=>history.length),length);
  await p.goBack({waitUntil:"commit"});
  await p.waitForURL(path(lang,"/"));
  await p.waitForFunction(()=>!history.state?.jojoPanel&&!document.querySelector('dialog[open],form[aria-modal]'));
  await p.goForward({waitUntil:"commit"});
  await p.waitForURL(url);
  await p.goBack({waitUntil:"commit"});
  await p.waitForURL(path(lang,"/"));
  await p.locator(".showroom-hero").first().waitFor();
  return runs;
}

async function laptop(p,keyboard,shot) {
  assert.equal(await p.locator('[data-qa="mobile-dock"]:visible,.nav-search-trigger:visible').count(),0);
  await press(p,trigger(p,"menu"),keyboard);
  await p.locator(keyboard?"dialog[data-instant] .slide-over-panel":".slide-over-panel[data-settled]").waitFor();
  await p.waitForTimeout(keyboard?80:680);
  assert.equal(await p.locator(".slide-over-panel [data-category-tile]").count(),0);
  assert.equal(await p.locator(".slide-over-panel a [data-arrow-swap]").count(),6);
  await screenshot(p,shot);
  await p.goBack({waitUntil:"commit"});
  await p.locator("dialog[open]").waitFor({state:"detached"});
  await p.goForward({waitUntil:"commit"});
  await p.locator(keyboard?"dialog[data-instant] .slide-over-panel":".slide-over-panel[data-settled]").waitFor();
  await p.keyboard.press("Escape");
  await p.locator("dialog[open]").waitFor({state:"detached"});
  const input=p.locator("header input[type=search]:visible").first();
  await input.fill("multix");
  await p.locator(".search-categories a[href*='/product/multix']").first().waitFor();
  assert.equal(await p.locator(".mobile-results,.quick-product").count(),0);
  await p.keyboard.press("Escape");
  await input.fill("");
  await p.keyboard.press("Escape");
}

async function check(p,width,lang,browser) {
  const base="compact-"+width+"-"+lang;
  const capture=browser.browserType()===chromium&&![360,430].includes(width);
  const output=[];
  for(const keyboard of [false,true]) {
    await p.emulateMedia({reducedMotion:keyboard?"reduce":"no-preference"});
    if(width>=1024) {
      await laptop(p,keyboard,capture&&!keyboard?base+"-menu":null);
      continue;
    }
    const full=![360,430].includes(width);
    const shot=capture&&!keyboard;
    if(full) {
      await press(p,trigger(p,"menu"),keyboard);
      output.push(await category(p,lang,true,keyboard,shot?base+"-menu":null));
    }
    await press(p,trigger(p,"search-toggle"),keyboard);
    await p.locator(".nav-search-surface input").waitFor();
    await p.waitForTimeout(keyboard?100:400);
    output.push(await stepper(p,keyboard,shot?base+"-search":null));
    if(full) output.push(await category(p,lang,false,keyboard,shot&&width<600?base+"-categories":null));
    else {
      await p.keyboard.press("Escape");
      await p.waitForFunction(()=>!history.state?.jojoPanel);
    }
  }
  if (![360,430].includes(width)) {
    const response=await p.goto(path(lang,"/no-such-page-compare"));
    assert.equal(response.status(),404);
    const regular=p.locator(".recovery [data-category-tile][data-size=regular]");
    await regular.first().waitFor();
    assert.equal(await regular.count(),5);
    assert.equal(await p.locator(".recovery .loading-link[data-category-tile]").count(),0);
  }
  return JSON.stringify(output);
}

for(const engine of [chromium,webkit]) {
  const browser=await engine.launch();
  try {
    for(const [w,h] of sizes) for(const lang of ["en","sw"]) {
      const label=[engine.name(),w,lang].join("-");
      if(process.argv[2]&&!label.includes(process.argv[2])) continue;
      let p;
      try {
        p=await load(browser,w,h,lang);
        console.log("PASS",label,await check(p,w,lang,browser));
      } catch(e) {
        console.error("FAIL",label,p?.url(),e.stack);
        if(p) await p.screenshot({path:"tmp/dec23-nav/debug-"+label+".png"}).catch(()=>{});
        process.exitCode=1;
      } finally {await p?.close()}
    }
  } finally {await browser.close()}
}
