import { chromium, webkit } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";

const dir = "tmp/dec23-nav/";
fs.mkdirSync(dir, { recursive: true });
const origin = "http://127.0.0.1:3405";
const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const pages = {home:"/", shop:"/shop", product:"/product/multix-multipurpose-detergent-lemon-fresh-5lt",
  cart:"/cart", checkout:"/checkout", contact:"/contact"};
const sizes = [[320,568],[360,800],[390,844],[430,932],[844,390],[768,1024],[820,1180]];
// "before" captures the original revision + local mockup. Run "after" and
// "compare" on the new build in the same workspace. "edges" uses "matrix" images.
const mode = process.argv[2];
assert.ok(["before","after","compare","matrix","detail","edges"].includes(mode),"Unknown navigation check");

async function load(browser, width, height, lang, route) {
  const p = await browser.newPage({ viewport:{width,height}, hasTouch:width<1024, serviceWorkers:"block" });
  p.setDefaultTimeout(9000);
  p.on("pageerror", e => { console.error(width,lang,route,e.message.slice(0,180)); process.exitCode=1; });
  await p.route("**/*", async r => {
    if (![origin,db].includes(new URL(r.request().url()).origin)) return r.abort();
    if (browser.browserType()===webkit && r.request().resourceType()==="document") {
      const response = await r.fetch({maxRedirects:0});
      const headers = response.headers();
      const key = "content-security-policy";
      if (headers[key]) headers[key]=headers[key].replace(/upgrade-insecure-requests;?/g,"");
      return r.fulfill({ response,headers });
    }
    return r.continue();
  });
  // Only the isolated browser context gets these sample cart lines.
  await p.addInitScript(lang=>{
    if(localStorage.getItem("jojo-usafi.cart.v1")) return;
    localStorage.setItem("jojo-usafi.locale.v1",lang);
    localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([
      {sku:"EP01-A02",quantity:1},{sku:"EP05-A03",quantity:2},{sku:"EP09-A07",quantity:3}
    ]));
  },lang);
  const url = origin + (lang==="sw"?"/sw":"") + (route==="home"&&lang==="sw"?"":pages[route]);
  assert.equal((await p.goto(url,{waitUntil:"domcontentloaded"})).status(),200);
  await p.waitForFunction(()=>sessionStorage.getItem("jojo-usafi.locale.applied.v1"));
  await p.evaluate(()=>document.fonts.ready);
  assert.equal((await p.locator("html").getAttribute("lang")).split("-")[0],lang);
  await p.waitForTimeout(600);
  return p;
}

async function baseline(browser) {
  for(const width of [1024,1440,1920]) {
    const p=await load(browser,width,900,"en","home");
    try {
      for (const view of ["header","menu","cart"]) {
        const isHeader = view==="header";
        if (!isHeader) {
          await p.locator('[data-qa-anchor="'+view+'"]:visible').first().click();
          await p.locator(".slide-over-panel[data-settled]").waitFor();
          await p.waitForTimeout(850);
        }
        const item = p.locator(isHeader?".showroom-header":".slide-over-panel");
        const file=dir+"base-"+width+"-"+view+".png";
        const shot=await item.screenshot();
        if(mode==="before") fs.writeFileSync(file,shot);
        else {
          const pixels = img => sharp(img).removeAlpha().raw().toBuffer();
          const a=await pixels(file),b=await pixels(shot);
          assert.equal(a.length,b.length);
          const change=a.reduce((n,c,i)=>n+Number(c!==b[i]),0);
          const delta=a.reduce((max,c,i)=>Math.max(max,Math.abs(c-b[i])),0);
          console.log("desktop",width,view,"changed channels",change,"max delta",delta);
          // At a rounded anti-aliased edge Chromium can differ by 1–2 levels.
          if(change > 125 || delta > 2) {
            fs.writeFileSync(file.replace("base","after"),shot);
            process.exitCode=1;
          }
        }
        if(!isHeader) {
          await p.keyboard.press("Escape");
          await item.waitFor({state:"detached"});
        }
      }
    } finally {await p.close()}
  }
}
async function mockup(browser) {
  for(const [width,height,lang] of [[390,844,"en"],[320,568,"sw"],[820,1180,"sw"],[844,390,"en"]]) {
    const p=await browser.newPage({viewport:{width,height}});
    await p.goto(pathToFileURL("docs/design/mobile-redesign/index.html").href+"?app");
    for(const screen of ["home","menu","search","drawer"]) {
      await p.evaluate(msg=>window.postMessage(msg,"*"),{jojo:"cmd",screen,lang,reduce:true,top:"A"});
      await p.waitForTimeout(600);
      await p.screenshot({path:dir+"mock-"+width+"-"+screen+".png"});
    }
    await p.close();
  }
}
if (mode==="before"||mode==="after") {
  const browser=await chromium.launch();
  try { await Promise.all([baseline(browser),mode==="before"?mockup(browser):null]); }
  finally {await browser.close()}
}

const action = (p,id) => p.locator('[data-qa-anchor="'+id+'"]:visible').first();
const drawer = ".slide-over-panel[data-settled]";
const sheet = "form[data-open][aria-modal]";
async function open(p,view) {
  const search=view==="search";
  await action(p,search?"search-toggle":view==="drawer"?"cart":view).click();
  await p.locator(search?sheet:drawer).waitFor();
  await p.waitForTimeout(search?400:650);
}
async function close(p) {
  await p.keyboard.press("Escape");
  await p.waitForFunction(()=>!document.querySelector('dialog[open], [aria-modal=true]') && !history.state?.jojoPanel);
  await p.waitForTimeout(180);
}
async function compare(browser,width,height,lang) {
  const p=await load(browser,width,height,lang,"home");
  try {
    for(const screen of ["home","menu","search","drawer"]) {
      if(screen!=="home") await open(p,screen);
      const name=width+"-"+screen;
      const right=await p.screenshot({path:dir+"site-"+name+".png"});
      const pair=sharp({create:{width:2*width+12,height,channels:3,background:"#c4ccda"}}).composite([
        {input:dir+"mock-"+name+".png",left:0,top:0},
        {input:right,left:width+12,top:0}
      ]);
      await pair.clone().png().toFile(dir+"pair-"+name+".png");
      await pair.webp({quality:88}).toFile("docs/qa/REDESIGN-NAV/pair-"+name+".webp");
      console.log("PAIR",name);
      if(screen!=="home") await close(p);
    }
  } finally {await p.close()}
}
if (mode==="compare") {
  const browser=await chromium.launch();
  try {
    await Promise.all([compare(browser,390,844,"en"), compare(browser,320,568,"sw")]);
    await Promise.all([compare(browser,820,1180,"sw"),compare(browser,844,390,"en")]);
  } finally {await browser.close()}
}

const dock = '[data-qa="mobile-dock"]';
async function bars(p,phone,route) {
  const shown=await p.evaluate(dock=>{
    const bars=[...document.querySelectorAll(dock+', [data-pdp-bar][data-visible="true"], [data-checkout-bar]')];
    return bars.filter(el=>el.getBoundingClientRect().top<innerHeight && el.offsetHeight && getComputedStyle(el).visibility==="visible")
      .map(el=>el.matches(dock)?"dock":el.hasAttribute("data-pdp-bar")?"pdp-add":"checkout-total");
  },dock);
  assert.ok(shown.length<=1,JSON.stringify(shown));
  if(shown.length) assert.equal(shown[0],await p.locator("html").getAttribute("data-bottom-bar"));
  if(!phone || route==="checkout") assert.ok(!shown.includes("dock"));
  else if(["home","contact","shop"].includes(route)) assert.deepEqual(shown,["dock"]);
  else assert.equal(shown.length,1);
  if(shown.includes("dock")) {
    assert.equal(await p.locator(dock+" > *").count(),5);
    assert.equal(await p.locator(dock+" .cart-count-feedback").innerText(),"6");
    const targets=await p.locator(dock+" > *").evaluateAll(els=>els.map(el=>[el.clientWidth,el.clientHeight,el.scrollWidth]));
    assert.ok(targets.every(([w,h,sw])=>w>=44&&h>=44&&sw<=w+1),JSON.stringify(targets));
  }
  return shown.join()||"none";
}
async function routeCheck(p,width,height,lang,route) {
  const header = p.locator("header.showroom-header");
  assert.equal(await header.count(),1);
  const phone=width<600;
  assert.equal(await header.evaluate(el=>el.hasAttribute("data-compact")),route!=="checkout");
  assert.equal(await p.locator(".nav-announcement").isVisible(),route==="home");
  if (route!=="checkout") {
    assert.ok(await header.locator(".showroom-logo").isVisible());
    assert.equal(await header.locator(".nav-search-trigger:visible").count(),1);
    assert.ok(!await header.locator(".showroom-header-search").isVisible());
    for(const key of ["cart","menu","language"]) {
      assert.equal(await header.locator('[data-qa-anchor="'+key+'"]:visible').count(),Number(!phone),key);
    }
    const rect=await header.boundingBox();
    assert.ok(rect.x>=0&&rect.x+rect.width<=width+1);
    assert.ok(await header.locator(".showroom-header-row").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.ok(await header.locator(".nav-search-trigger").evaluate(el=>el.offsetHeight>=44));
  }
  if (route==="cart") {
    const rows=p.locator(".cart-lines .cart-line");
    await rows.nth(2).waitFor();
    assert.equal(await rows.count(),3);
    for (const row of await rows.all()) {
      const photo=await row.locator(".cart-photo").boundingBox();
      for (const selector of [".cart-name",".cart-unit",".cart-quantity",".cart-amount"]) {
        const box=await row.locator(selector).boundingBox();
        assert.ok(box.x>=photo.x+photo.width-1 || box.y>=photo.y+photo.height-1,
          "Cart photo overlaps "+selector);
      }
    }
  }
  const bar=await bars(p,phone,route);
  await p.screenshot({path:dir+[p.context().browser().browserType().name(),lang,width,route].join("-")+".png"});
  const positions=new Set([bar]);
  if(["product","cart","checkout"].includes(route)){
    for(const fraction of [.5,1]){
      await p.evaluate(n=>scrollTo({top:n*(document.documentElement.scrollHeight-innerHeight),behavior:"instant"}),fraction);
      await p.waitForTimeout(350);
      positions.add(await bars(p,phone,route));
    }
  }
  return [...positions].join("/");
}

async function detailCheck(p,width,height,lang) {
  const phone=width<600;
  const header=p.locator(".showroom-header");
  const offset=()=>p.evaluate(()=>Math.round(document.querySelector("main").getBoundingClientRect().top+scrollY));
  const initial=await offset();
  for(const y of [320,160,0]) {
    await p.evaluate(top=>scrollTo({top,behavior:"instant"}),y);
    await p.waitForTimeout(360);
    const rect=await header.boundingBox();
    assert.equal(await offset(),initial,"scroll moved content");
    assert.equal(rect.y+rect.height<2,phone&&y===320,JSON.stringify(rect));
  }
  const locked=async()=>{
    assert.ok(await p.evaluate(()=>document.documentElement.style.overflowY==="hidden"));
    assert.equal(await p.locator(dock+":visible").count(),0);
  };
  await open(p,"menu");
  await locked();
  const nav=p.locator(drawer+" nav");
  const labels=await nav.locator('a[href]').evaluateAll(links=>links.map(l=>l.pathname.replace(/^\/sw/,"")));
  assert.deepEqual(labels.slice(-3),["/shop","/track-order","/contact"]);
  const tiles=nav.locator('.nav-categories li a[data-category-tile][data-size=compact]');
  assert.equal(await tiles.count(),6);
  // Read the grid in one frame. The drawer can still be moving between
  // separate browser calls, even when two tiles share the same row.
  const tops=await tiles.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
  assert.equal(tops[0],tops[1]);
  assert.ok(tops[2]>tops[0]);
  await nav.locator("[data-choose-language]").click();
  const current=p.locator('[data-language-switch=chooser] [aria-pressed=true]');
  await current.waitFor();
  assert.equal(await current.getAttribute("lang"),lang);
  await p.waitForTimeout(350);
  const card=await p.locator('[role=dialog][aria-modal]').boundingBox();
  assert.ok(Math.abs(2*card.x+card.width-width)<3&&Math.abs(2*card.y+card.height-height)<3);
  await locked();
  await p.goBack({waitUntil:"commit"});
  await current.waitFor({state:"detached"});
  await p.waitForTimeout(300);
  await action(p,"cart").focus();
  await open(p,"drawer");
  await locked();
  const rows=p.locator(".cart-drawer-items li");
  assert.equal(await rows.count(),3);
  const one=rows.first().locator("button");
  assert.equal(await one.count(),2);
  const remove=await one.first().getAttribute("aria-label");
  await one.last().tap();
  assert.notEqual(await one.first().getAttribute("aria-label"),remove);
  await one.first().tap();
  assert.equal(await one.first().getAttribute("aria-label"),remove);
  await one.first().tap();
  assert.equal(await rows.count(),2);
  assert.equal(await p.locator('.cart-drawer-summary a[href$="/checkout"]').count(),1);
  await close(p);
  assert.ok(await action(p,"cart").evaluate(el=>el===document.activeElement),"cart focus");
  await open(p,"search");
  await locked();
  const input=p.locator(sheet+" input");
  assert.ok(await input.evaluate(e=>e===document.activeElement));
  const surface=await p.locator(".nav-search-surface").boundingBox();
  assert.equal(surface.width,Math.min(680,width));
  assert.ok(Math.abs(surface.x*2+surface.width-width)<2);
  const results=p.locator(".quick-product");
  await results.first().waitFor();
  assert.equal(await results.count(),4);
  const categories=p.locator('.mobile-results .nav-categories li a[data-category-tile][data-size=compact]');
  assert.equal(await categories.count(),6);
  const columns=phone?2:3;
  assert.equal((await categories.first().boundingBox()).y,(await categories.nth(columns-1).boundingBox()).y);
  assert.ok((await categories.nth(columns).boundingBox()).y>(await categories.first().boundingBox()).y);
  const first=results.first();
  assert.ok(await first.locator(".nav-price").isVisible());
  const previousHeight=(await first.boundingBox()).height;
  const increase=first.locator(".quick-buy [data-open] > button");
  const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")).reduce((n,l)=>n+l.quantity,0));
  const original=await stored();
  await increase.tap();
  await first.locator('.quick-buy [data-open=true]').waitFor();
  await p.waitForFunction(n=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")).reduce((s,l)=>s+l.quantity,0)===n+1,original);
  assert.equal((await first.boundingBox()).height,previousHeight);
  await input.fill("zzqnotfound");
  await p.locator(".mobile-results h2[role=status]").waitFor();
  await input.fill("multix");
  assert.ok(await results.count());
  // A client-side route change doesn't reset the document's networkidle
  // event. Let Shop finish its route prefetches before deliberately reloading
  // or closing the page. WebKit reports cancelled fetches as page errors.
  const pending=new Set();
  let lastRequest=Date.now();
  p.on("request",r=>{
    if (new URL(r.url()).searchParams.has("_rsc")) {
      pending.add(r);
      lastRequest=Date.now();
    }
  });
  const done=r=>{if(pending.delete(r)) lastRequest=Date.now()};
  p.on("requestfinished",done);
  p.on("requestfailed",done);
  async function waitForResults() {
    await match.waitFor();
    lastRequest=Date.now();
    const deadline=lastRequest+9000;
    while(pending.size||Date.now()-lastRequest<500) {
      assert.ok(Date.now()<deadline,"Shop prefetch still pending");
      await p.waitForTimeout(100);
    }
  }
  await p.locator('.mobile-results button[type=submit]').tap();
  await p.waitForURL(origin+(lang==="sw"?"/sw":"")+"/shop?q=multix");
  const match=p.locator('main a.product-card-title-link[href*="/product/multix"]').first();
  await waitForResults();
  await p.reload({waitUntil:"domcontentloaded"});
  await waitForResults();
  await p.waitForFunction(()=>document.querySelector('[data-qa-anchor=cart] .cart-count-feedback')?.textContent==="6");
  return "scroll,menu,language,cart,search,storage";
}

if (mode==="matrix" || mode==="detail") {
  for(const engine of [chromium,webkit]) {
    const browser=await engine.launch();
    const cases=[];
    for(const size of sizes) for(const lang of ["en","sw"]) {
      for(const route of mode==="matrix"?Object.keys(pages):["home"]) {
        const item=[...size,lang,route];
        if(!process.argv[3]||[engine.name(),...item].join("-").includes(process.argv[3])) cases.push(item);
      }
    }
    async function worker() {
      while(cases.length){
        const args=cases.shift();
        let p;
        try {
          p=await load(browser,...args);
          const summary=await (mode==="matrix"?routeCheck:detailCheck)(p,...args);
          console.log("PASS",engine.name(),...args,summary);
        } catch(e) {
          console.error("FAIL",engine.name(),...args,e.stack);
          process.exitCode=1;
        } finally {await p?.close()}
      }
    }
    try {await Promise.all(Array.from({length:mode==="matrix"?4:2},worker))}
    finally {await browser.close()}
  }
}

// One contact sheet for each language showing the top and bottom of six routes.
// Full-size captures stay under tmp/.
if(mode==="edges") {
  for (const [engine,lang,width] of [["chromium","en",390],["webkit","sw",320]]) {
    const gap=12, top=128, bottom=100, pieces=[];
    let i=0;
    for(const route of Object.keys(pages)) {
      const src=sharp(dir+[engine,lang,width,route].join("-")+".png");
      const {height}=await src.metadata();
      const x=i%3*(width+gap), y=Math.floor(i/3)*(top+bottom+2*gap);
      for(const [offset,h,target] of [[0,top,y],[height-bottom,bottom,y+gap+top]]) {
        pieces.push({input:await src.clone().extract({left:0,top:offset,width,height:h}).png().toBuffer(),left:x,top:target});
      }
      i++;
    }
    await sharp({create:{width:3*width+2*gap,height:2*(top+bottom)+3*gap,channels:3,background:"#d9e2ef"}})
      .composite(pieces).webp({quality:90}).toFile("docs/qa/REDESIGN-NAV/routes-"+lang+".webp");
  }
}
