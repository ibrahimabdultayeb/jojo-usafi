import { mergedHome, mergedReceipt } from "./merged.mjs";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { cart, key, origin, path, phone, routes, sample } from "./measure.mjs";

const endpoint = origin + "/api/shelf?";
const shelf = query => fetch(endpoint + query, { redirect: "error" });
const action = (p,id) => p.locator('[data-qa-anchor="'+id+'"]:visible').first();
const count = p => p.locator('[data-qa="mobile-dock"] .cart-count-feedback');
const saved = p => p.evaluate(k=>JSON.parse(localStorage.getItem(k)), key);
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function contract() {
  for (const q of ["mode=packs&sku=x", "mode=packs"+"&sku=AA".repeat(25), "mode=search&cost=1",
    "mode=shop&offset=-2", "mode=shop&q="+"x".repeat(2049)]) assert.equal((await shelf(q)).status,400);
  // Exercise Next's actual method dispatch, including bodyless HEAD/OPTIONS.
  const url = endpoint + "mode=search";
  for (const [method, status] of [["POST",405],["PUT",405],["PATCH",405],["DELETE",405],
    ["HEAD",200],["OPTIONS",204]]) {
    const response = await fetch(url, { method, redirect: "error" });
    assert.equal(response.status, status, method);
    assert.equal(await response.text(), "", method);
    if (method === "OPTIONS") assert.deepEqual(response.headers.get("allow").split(/, */).sort(), ["GET","HEAD","OPTIONS"]);
  }
  for (const q of ["mode=search&offset=1&offset=2","mode=search&mode=search",
    "mode=packs&sku=AA&private=1","mode=suggestions" + "&sku=AA".repeat(500),
    "mode=shop" + ("&brand=" + "a".repeat(80)).repeat(25)]) {
    const bad = await shelf(q);
    assert.equal(bad.status,400);
    assert.equal(bad.headers.get("cache-control"),"no-store");
  }
  const q="mode=packs&sku="+sample[0]+"&sku=ZZ-MISSING";
  const packs=await shelf(q);
  assert.equal(packs.status,200);
  const data=await packs.json();
  assert.deepEqual(data.products.map(p=>p.sku),sample.slice(0,1));
  assert.equal(packs.headers.get("cache-control"),"public, max-age=0, must-revalidate");
  const etag=packs.headers.get("etag");
  assert.ok(etag);
  assert.equal((await fetch(endpoint+q,{headers:{"if-none-match":etag},redirect:"error"})).status,304);
  for (const query of ["mode=search","mode=shop&offset=24","mode=suggestions&sku=EP04-A06"]) {
    const response = await shelf(query);
    const {products} = await response.json();
    assert.ok(products.length>0);
    assert.ok(products.length<= (query.includes("suggestions")?4:query.includes("shop")?24:96));
    assert.doesNotMatch(JSON.stringify(products),/"(cost|guidance|supplierId|source|ean|flags|itf14|offerPrice|lowStockThreshold|staff|publishable)":/);
  }
  console.log("PASS endpoint, cache revalidation, caps, absent SKUs and shelf fields");
}

async function basket(p,lang) {
  let release;
  const held = new Promise(resolve=>{release=resolve});
  const lookups=[];
  await p.route(endpoint+"**",async r=>{
    const url=new URL(r.request().url());
    lookups.push(url.searchParams.getAll("sku"));
    await held;
    return r.continue();
  });
  try {
    await p.goto(path(lang,routes.home));
    await count(p).waitFor();
    assert.equal(await count(p).innerText(),"20");
    const btn=p.locator('.showroom-shelf-card [data-open=false] > button[aria-busy=false]:enabled').first();
    await btn.evaluate(el=>el.click());
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).length===21,key);
    assert.equal(await count(p).innerText(),"21");
    await action(p,"cart").tap();
    await p.locator('dialog[open] [data-shelf=slow]').waitFor();
    assert.equal(await p.locator(".cart-drawer-summary a").count(),0);
    assert.deepEqual(lookups,[sample]);
    release();
    await p.locator(".cart-drawer-items li").nth(20).waitFor({state:"attached"});
    assert.deepEqual((await saved(p)).slice(0,20),cart(20));
    await p.goBack();
    await p.locator(".cart-drawer-items:visible").waitFor({state:"hidden"});
    await p.goForward();
    await p.locator(".cart-drawer-items:visible").waitFor();
    assert.equal(await p.locator(".cart-drawer-items li").count(),21);
    return "20 lines, instant count, Add while pending, Back and Forward";
  } finally {release()}
}

async function checkout(p,lang) {
  let finish;
  const pending=new Promise(resolve=>{finish=resolve});
  const lookups=[];
  await p.route(endpoint+"**",async r=>{
    lookups.push(new URL(r.request().url()).searchParams.getAll("sku"));
    await pending;
    await r.continue();
  });
  try {
    await p.goto(path(lang,routes.checkout));
    await p.locator("main .section-loader").first().waitFor();
    await p.locator(".checkout-summary [data-shelf=slow]").waitFor();
    assert.equal(await p.locator(".checkout-summary .purchase-items").count(),0);
    assert.deepEqual(lookups,[sample]);
    assert.equal(await p.locator('main .storefront-action[href$="/shop"]').count(),0);
    assert.equal(await p.locator("[data-checkout-bar] button:enabled").count(),0);
    finish();
    await p.locator("[data-checkout-bar] button:enabled").waitFor();
    assert.equal(await p.locator(".checkout-summary .purchase-items li").count(),20);
    assert.deepEqual(JSON.parse(await p.locator('#checkout-form input[name="cart"]').inputValue()),cart(20));
    assert.deepEqual(await saved(p),cart(20));
    return "Checkout holds the summary until all saved lines resolve";
  } finally {finish()}
}

async function recovery(p,lang) {
  // Wait for the cart's checkout link to finish prefetching before
  // reloading or closing the document. WebKit reports cancellations.
  const pending=new Set();
  p.on("request",r=>{ if(new URL(r.url()).searchParams.has("_rsc")) pending.add(r) });
  const end=r=>pending.delete(r);
  p.on("requestfinished",end);
  p.on("requestfailed",end);
  async function settle() {
    await p.waitForLoadState("networkidle");
    await delay(400);
    const deadline=Date.now()+8000;
    while (pending.size) {
      assert.ok(Date.now()<deadline,"Pending cart route requests");
      await delay(100);
    }
  }
  let failed=true;
  await p.route(endpoint+"**",r=>failed?r.fulfill({status:503,body:"unavailable"}):r.continue());
  await p.goto(path(lang,routes.cart));
  await p.locator("main [data-shelf=failed] button").waitFor();
  assert.equal(await p.locator('main .storefront-action[href$="/shop"]').count(),0);
  assert.deepEqual(await saved(p),cart(20));
  failed=false;
  await p.locator("main [data-shelf=failed] button").click();
  await p.locator("main li:has(a[href*='/product/'])").nth(19).waitFor({state:"attached"});
  await settle();
  await p.evaluate(([key,lines])=>localStorage.setItem(key,JSON.stringify(lines)),
    [key,[...cart(1),...Array.from({length:26},(_,i)=>({sku:"ZZ-NO-SALE-"+i,quantity:1}))]]);
  const sizes=[];
  p.on("request",r=>{ if(r.url().startsWith(endpoint)) sizes.push(new URL(r.url()).searchParams.getAll("sku").length) });
  await p.reload();
  await p.locator('[data-checkout-bar] a[href$="/checkout"]').waitFor();
  assert.equal(await p.locator('main a[href$="/checkout"]').count(),1);
  assert.equal(await p.locator("main li:has(a[href*='/product/'])").count(),1);
  assert.deepEqual(sizes,[24,3]);
  assert.equal((await saved(p)).length,27);
  await settle();
  return "failure, retry, two batches, missing packs omitted";
}

async function search(p,lang) {
  const requests=[];
  await p.route(endpoint+"**",async r=>{
    requests.push(new URL(r.request().url()).searchParams.get("mode"));
    if(requests.length===1) {
      await delay(1900);
      await r.continue().catch(()=>{});
    } else await r.continue();
  });
  await p.goto(path(lang,routes.home));
  await p.locator(".showroom-shelf-card button:enabled").first().waitFor();
  assert.equal(requests.length,0);
  await action(p,"search-toggle").tap();
  const input=p.locator(".nav-search-surface input");
  await input.fill("multix");
  await p.locator('.mobile-results [data-shelf=slow]').waitFor();
  await input.fill("ozone");
  const rows=p.locator(".quick-product");
  await rows.first().waitFor();
  assert.match(await rows.first().innerText(),/ozone/i);
  if (p.context().browser().browserType().name()==="chromium") {
    const cdp=await p.context().newCDPSession(p);
    await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  }
  const times=[];
  for(const term of ["multix","ozone","quack","multix"]) {
    const ms=await input.evaluate((el,term)=>new Promise(resolve=>{
      const start=performance.now();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(el,term);
      el.dispatchEvent(new Event("input",{bubbles:true}));
      function check() {
        if (document.querySelector(".quick-product")?.innerText.toLowerCase().includes(term) ||
            performance.now()-start>1500) resolve(Math.round(performance.now()-start));
        else requestAnimationFrame(check);
      }
      requestAnimationFrame(check);
    }),term);
    times.push(ms);
    assert.match(await rows.first().innerText(),new RegExp(term,"i"));
  }
  assert.deepEqual(requests,["search"]);
  assert.ok(Math.max(...times)<200,JSON.stringify(times));
  await rows.first().locator(".quick-buy [data-open] > button").tap();
  await rows.first().locator(".quick-buy [data-open=true]").waitFor();
  await p.goBack();
  await input.waitFor({state:"hidden"});
  assert.equal((await saved(p)).length,1);
  return "slow search, latest input, Add, local input to matching frame (ms) "+times;
}

async function offline(p,lang) {
  await p.goto(path(lang,routes.home));
  await p.locator(".showroom-shelf-card [data-open=false] > button:enabled").first().waitFor();
  await p.context().setOffline(true);
  await action(p,"search-toggle").tap();
  await p.locator(".mobile-results [data-shelf=offline] button").waitFor();
  await p.context().setOffline(false);
  await p.locator(".quick-product").first().waitFor();
  assert.equal(await p.locator(".quick-product").count(),4);
  return "offline message, automatic reconnection, popular rows";
}

async function paging(p,lang) {
  const requests=[];
  p.on("request",r=>{if(r.url().startsWith(endpoint)) requests.push(r.url())});
  const grid="[data-shop-grid]:not([inert] *) > [data-family]";
  const cards=p.locator(grid);
  const families=()=>cards.evaluateAll(els=>els.map(el=>el.dataset.family));
  await p.goto(path(lang,routes.shop+"?sort=price-asc&per=12"));
  await p.waitForFunction(grid=>history.state?.shopEntry && document.querySelectorAll(grid).length===12,grid);
  const first=await families();
  assert.equal(new Set(first).size,12);
  await p.locator('a[rel=next]:visible').last().click();
  await p.waitForURL(url=>url.searchParams.get("page")==="2");
  await p.waitForFunction(([grid,id])=>document.querySelectorAll(grid).length===12 &&
    document.querySelector(grid).dataset.family!==id,[grid,first[0]]);
  const second=await families();
  assert.equal(new Set([...first,...second]).size,24);
  const list=p.url();
  assert.equal(new URL(list).searchParams.get("sort"),"price-asc");
  assert.deepEqual(requests,[],"Shop should page on the server without pack lookups");

  const link=cards.nth(6).locator("a[aria-label]:not([aria-hidden])").first();
  const product=new URL(await link.getAttribute("href"),list).href;
  assert.match(product,/\/product\//);
  await link.click();
  await p.waitForURL(product);
  await p.goBack();
  await p.waitForURL(list);
  await p.waitForFunction(href=>document.activeElement?.href===href,product);
  assert.deepEqual(await families(),second);
  await p.goForward();
  await p.waitForURL(product);
  return "sorted family pages, product Back with focus and Forward";
}

await contract();
for (const engine of [chromium,webkit]) {
  const browser=await engine.launch();
  try {
    for (const lang of ["en","sw"]) for (const check of [basket,recovery,checkout,search,offline,paging,mergedHome,mergedReceipt]) {
      const label=engine.name()+"-"+lang+"-"+check.name;
      if(process.argv[2]&&!label.includes(process.argv[2])) continue;
      const p=await phone(browser,lang,[basket,recovery,checkout].includes(check)?20:[mergedHome,mergedReceipt].includes(check)?1:0);
      // WebKit upgrades loopback HTTP assets to HTTPS under the production
      // policy. Same document-only harness exception as REDESIGN-NAV.
      if (engine===webkit) await p.route(origin+"/**",async r=>{
        if (r.request().resourceType()!=="document") return r.fallback();
        const response=await r.fetch({maxRedirects:0});
        const headers=response.headers();
        const policy="content-security-policy";
        if(headers[policy]) headers[policy]=headers[policy].replace(/upgrade-insecure-requests;?/g,"");
        return r.fulfill({response,headers});
      });
      p.on("pageerror",()=>console.error("Browser error at",label,p.url()));
      p.setDefaultTimeout(10000);
      try {console.log("PASS",label,await check(p,lang))}
      catch(e) {console.error("FAIL",label,e);process.exitCode=1}
      finally {await p.context().close()}
    }
  } finally {await browser.close()}
}
