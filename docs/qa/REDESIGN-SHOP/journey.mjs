import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const base = "http://127.0.0.1:3404", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
const browser = await chromium.launch();
const errors = [];
const grid = "[data-shop-grid]:not([inert] *)";
const cards = grid+" > [data-family]";
async function open(lang, js=true) {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    javaScriptEnabled:js,serviceWorkers:"block",reducedMotion:lang==="sw"?"reduce":"no-preference"});
  page.setDefaultTimeout(14000);
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>[base,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
  await page.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),lang);
  return page;
}
async function savedLayout(lang,url) {
  const page=await open(lang);
  await page.context().addCookies([{name:"jojo_shop_rows",value:"345",url:base}]);
  await page.goto(url+"?rows=3");
  await page.waitForFunction(()=>history.state?.shopEntry);
  const choices=page.locator("[data-band]:visible button");
  const label=n=>n+(lang==="en"?" per row":" kwa mstari");
  assert.deepEqual(await choices.evaluateAll(nodes=>nodes.map(b=>b.ariaLabel)),[label(1),label(2)]);
  assert.equal(await choices.last().getAttribute("aria-pressed"),"true");
  const item=page.locator(cards).nth(6);
  await item.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await page.waitForTimeout(500);
  const id=await item.getAttribute("data-family");
  for(const [width,n] of [[768,4],[390,2]]) {
    await page.setViewportSize({width,height:844});
    await page.waitForFunction(([selector,id,n])=>{
      const shelf=document.querySelector(selector);
      const match=Array.from(shelf.children).find(el=>el.dataset.family===id);
      const box=match?.getBoundingClientRect();
      return getComputedStyle(shelf).gridTemplateColumns.split(" ").length===n &&
        box && box.top<innerHeight/2 && box.bottom>innerHeight/2;
    },[grid,id,n]);
    assert.equal(await page.locator("[data-band]:visible [aria-pressed=true]").getAttribute("aria-label"),label(n));
  }
  await page.close();
}
async function crawl(lang, url) {
  const page=await open(lang,false);
  const seen=new Set(), families=new Set();
  let next=url;
  for(let i=1;next;i++) {
    assert.ok(i<=4);
    const response=await page.goto(next);
    assert.equal(response.status(),200);
    const canonical=new URL(await page.locator("link[rel=canonical]").last().getAttribute("href"));
    assert.equal(canonical.search,i===1?"":"?page="+i);
    assert.equal(canonical.pathname,new URL(url).pathname);
    assert.ok(await page.locator(cards).first().isVisible(),"cards visible without scripts");
    assert.ok(await page.locator(cards+" a[aria-label]").first().isVisible(),"links visible without scripts");
    assert.equal(await page.locator(cards+" img").count(),await page.locator(cards).count(),"all photos retained without scripts");
    const links=await page.locator(cards+" a").evaluateAll(els=>els.map(el=>el.pathname));
    for (const link of links) seen.add(link);
    for (const id of await page.locator(cards).evaluateAll(els=>els.map(el=>el.dataset.family))) {
      assert.ok(!families.has(id)); families.add(id);
    }
    const href=await page.locator('a[rel=next]').last().getAttribute("href");
    next=href?new URL(href,url).href:null;
  }
  assert.equal(seen.size,95);
  assert.equal(families.size,48);
  console.log(lang,"without JS",families.size,seen.size);
  await page.close();
}
async function check(lang,url) {
  const page=await open(lang);
  const count=async n=>page.waitForFunction(([selector,n])=>document.querySelectorAll(selector).length===n,[cards,n]);
  const shot=name=>page.screenshot({path:fileURLToPath(new URL(lang+"-"+name+".jpg",import.meta.url)),quality:88});
  const visit=async query=>{
    await page.goto(url+query);
    await page.waitForFunction(()=>history.state?.shopEntry);
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(300);
  };
  await visit("");
  await count(12);
  const original=await page.locator(cards).first().getAttribute("data-family");
  await page.locator('a[rel=next]:visible').last().click();
  await page.waitForURL(/page=2/);
  await page.waitForFunction(([selector,id])=>document.querySelector(selector)?.dataset.family!==id,[cards,original]);
  const frames=await page.evaluate(async selector=>{
    const first=document.querySelector(selector), out=[];
    for(let i=0;i<14;i++){
      const s=getComputedStyle(first);
      out.push([Number(s.opacity),s.transform]);
      await new Promise(requestAnimationFrame);
    }
    return out;
  },cards);
  console.log(lang,"motion samples",new Set(frames.map(f=>f[1])).size);
  if(lang==="sw") assert.ok(frames.every(f=>f[1]==="none"));
  else assert.ok(frames.some(f=>f[1]!=="none"));
  await page.waitForTimeout(850);
  const picker=page.locator('.shop-shell [role=group][tabindex] [role=combobox]');
  const bar=page.locator(".shop-bar");
  const landing = await page.evaluate(()=>[scrollY,...[".showroom-header",".shop-bar",".shop-shell [role=group][tabindex] [role=combobox]"].map(sel=>{
    const box=document.querySelector(sel).getBoundingClientRect();
    return [box.top,box.bottom];
  })]);
  console.log("landing",landing);
  assert.ok((await picker.boundingBox()).y >= (await bar.boundingBox()).y+55);
  await picker.focus(); await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown"); await page.keyboard.press("Enter");
  await count(24);
  await page.waitForTimeout(620);
  await page.locator(".shop-sheet-trigger").tap();
  const sheet=page.locator("dialog[open].bottom-sheet");
  const brand=sheet.locator("input[type=checkbox]");
  await brand.first().waitFor({state:"attached"});
  assert.equal(await brand.count(),8);
  await sheet.locator(".shop-choices button").click();
  assert.ok(await brand.count()>8);
  await sheet.locator("label").filter({hasText:/Kitchen|Jikoni/}).click();
  await sheet.locator('[name=shop-sort]').nth(1).check();
  await sheet.locator("label").filter({hasText:"Multix"}).click();
  const submit=sheet.locator("button").last();
  assert.match(await submit.innerText(),/4/);
  assert.ok(!new URL(page.url()).searchParams.has("need"));
  await submit.tap();
  await page.waitForURL(/brand=multix/);
  await count(4);
  const params=new URL(page.url()).searchParams;
  assert.equal(params.get("need"),"kitchen");
  assert.equal(params.get("sort"),"price-asc");
  assert.ok(!params.has("page"));
  await page.waitForTimeout(500);
  await shot("filtered");
  for(const [query,n] of [["?need=kitchen",9],["?category=laundry-care",9],["?brand=multix",4],
     ["?q=EP01-A06",1],["?q=zero-xxyy-938472",0]]) {
    await visit(query);
    await count(n);
    if(!n) {
      assert.ok(await page.locator(".shop-empty").isVisible());
      await shot("empty");
    }
    if(n===1) assert.equal(await page.locator(cards).getAttribute("data-sku"),"EP01-A06");
  }
  await visit("?page=2&per=12");
  await page.evaluate(()=>scrollTo({top:540,behavior:"instant"}));
  await page.waitForTimeout(430);
  const aligned=()=>page.evaluate(()=>{
    const header=document.querySelector(".showroom-header").getBoundingClientRect();
    const bar=document.querySelector(".shop-bar").getBoundingClientRect();
    return Math.abs(bar.top-Math.max(0,header.bottom));
  });
  assert.ok(await aligned()<=.5,"bar separated on scroll down");
  await page.evaluate(()=>scrollTo({top:300,behavior:"instant"}));
  await page.waitForTimeout(430);
  assert.ok(await aligned()<=.5,"bar separated on scroll up");
  // Lazy cards replace their size links on activation. Anchor to the family first.
  const link=page.locator(cards).nth(7).locator("a[aria-label]").first();
  await link.evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}));
  await page.waitForTimeout(600);
  const before=await page.evaluate(()=>scrollY);
  await link.click(); await page.waitForURL(/product\//);
  await page.goBack(); await page.waitForURL(/page=2/);
  await count(12);
  await page.waitForTimeout(850);
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-before)<=2,"product visit lost scroll");
  await page.context().setOffline(true);
  await page.locator("a[rel=next]:visible").last().click();
  await page.locator(".shop-offline").waitFor();
  await shot("offline");
  await page.context().setOffline(false);
  await page.locator(".shop-offline button").click();
  await page.waitForURL(/page=3/);
  await page.waitForTimeout(900);
  console.log(lang,"page size, filters, query, empty, PDP Back, paging retry passed");
  await page.close();
}
try {
  for (const lang of ["en","sw"]) {
    const url=base+(lang==="sw"?"/sw":"")+"/shop";
    await savedLayout(lang,url);
    await crawl(lang,url);
    await check(lang,url);
  }
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
