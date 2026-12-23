import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = "http://127.0.0.1:3404", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
const browser = await chromium.launch();
const errors = [];
try {
  for (const [lang,width] of [["en",1024],["sw",1440]]) {
    const page = await browser.newPage({viewport:{width,height:800},serviceWorkers:"block",reducedMotion:"reduce"});
    page.setDefaultTimeout(12000);
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",r=>[base,db].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
    await page.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),lang);
    await page.goto(base+(lang==="en"?"/shop":"/sw/shop"));
    const cards="[data-shop-grid]:not([inert] *) > [data-family]";
    const count=n=>page.waitForFunction(([s,n])=>document.querySelectorAll(s).length===n,[cards,n]);
    await count(24);
    assert.ok(!await page.locator(".shop-sheet-trigger").isVisible());
    await page.locator('.shop-bar nav a[href*="need=kitchen"]').click();
    await count(9);
    const brand=page.locator('.shop-side a[data-brand="multix"]');
    await brand.click();
    await count(4);
    const item=page.locator(cards).filter({has:page.locator('button[aria-pressed=false]:visible span:not([data-out]),[role=combobox]:visible')}).first();
    const id=await item.getAttribute("data-family");
    const card=page.locator(cards+'[data-family="'+id+'"]');
    const old=await card.getAttribute("data-sku");
    const picker=item.locator('[role=combobox]:visible');
    if (await picker.count()) {
      await picker.click();
      await page.locator('[role=listbox] [role=option][aria-selected=false]:not([aria-disabled=true])').first().click();
    } else await item.locator('button[aria-pressed=false]:visible span:not([data-out])').first().click();
    const sku=await card.getAttribute("data-sku");
    assert.notEqual(sku,old);
    await page.locator('.shop-side a[href*="sort=price-asc"]').click();
    await page.waitForURL(/sort=price-asc/);
    await page.locator('.shop-side a[href*="sort=price-asc"][aria-current]:not([data-brand])').waitFor();
    await count(4);
    const prices=await page.locator(cards+" [data-size=regular]").evaluateAll(nodes=>nodes.map(el=>Number(el.innerText.replace(/\D/g,""))));
    assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
    assert.equal(await card.getAttribute("data-sku"),sku);
    await page.reload();
    await count(4);
    assert.equal(await card.getAttribute("data-sku"),sku);
    await card.locator('[data-open=false] button[aria-busy=false]:enabled:not([inert] *)').click();
    await page.waitForFunction(sku=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")||"[]")
      .some(line=>line.sku===sku && line.quantity===1),sku);
    await brand.click();
    await count(9);
    assert.ok(!new URL(page.url()).searchParams.has("brand"));
    console.log("passed",width,lang,"Kitchen, brand, size, price order, reload and Add",prices);
    await page.close();
  }
  assert.deepEqual(errors,[]);
} finally {await browser.close();}
