// Local browser checks for the Home and checkout integration. Only the test
// runner requests the full published list, as an independent reference.
import assert from "node:assert/strict";
import { origin, key, path, cart } from "./measure.mjs";

const endpoint = origin + "/api/shelf?";
const picks = ["EP01-A02","EP05-A03","EP09-A07","EP02-B06","EP04-A06","EP06-A03"];
const surfex = "EP18-A07";
const price = n => "TZS " + n.toLocaleString("en-TZ");
const read = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
async function records(url) {
  const response = await fetch(url, { headers:{RSC:"1"}, redirect:"error" });
  assert.match(response.headers.get("content-type"), /text\/x-component/);
  const data = await response.text();
  assert.doesNotMatch(data, /"(supplierId|lowStockThreshold|publishable|itf14)":/);
  return [...data.matchAll(/"sku":"([^"]+)"/g)].map(m=>m[1]).sort();
}

async function add(p, row, pack) {
  const amount = await row.locator('span[data-size="regular"]').textContent();
  assert.equal(amount.trim(),price(pack.price),pack.sku);
  const buy = row.locator("[data-open] > button");
  await buy.waitFor();
  const available = pack.inStock && pack.stockQty > 0;
  assert.equal(await buy.isEnabled(),available,pack.sku);
  if (!available) return 0;
  const previous = (await read(p)).find(l=>l.sku===pack.sku)?.quantity ?? 0;
  await buy.tap();
  await p.waitForFunction(([key,sku,count])=>JSON.parse(localStorage.getItem(key))
    .some(line=>line.sku===sku && line.quantity===count),[key,pack.sku,previous+1]);
  return 1;
}

export async function mergedHome(p, lang) {
  const products = [];
  for (;;) {
    const response = await fetch(endpoint + "mode=search&offset=" + products.length,{redirect:"error"});
    const data = await response.json();
    assert.ok(data.products.length);
    products.push(...data.products);
    if (!data.more) break;
  }
  const find = sku => products.find(pack=>pack.sku===sku);
  const families = picks.map(sku=>find(sku).familyId);
  const selected = products.filter(pack=>families.includes(pack.familyId));
  const expected = [...selected.map(pack=>pack.sku),surfex].sort();
  assert.ok(expected.length < products.length);
  assert.deepEqual(await records(path(lang,"/")),expected);
  const calls = [];
  let release;
  const gate = new Promise(resolve=>{release=resolve});
  await p.route(endpoint+"**",async r=>{
    calls.push(new URL(r.request().url()).search);
    await gate;
    await r.fallback();
  });
  let added=0;
  try {
    await p.setViewportSize({width:390,height:844});
    await p.goto(path(lang,"/"),{waitUntil:"domcontentloaded"});
    const cards = p.locator(".showroom-shelf-card article[data-family]");
    // The streamed shell can overlap the hydrated page briefly. Require
    // exactly one set of cards, with a working selector for every family.
    await p.waitForFunction(n=>{
      const cards=[...document.querySelectorAll(".showroom-shelf-card article[data-family]")];
      return cards.length===n && cards.every(card=>card.querySelector("button[aria-pressed]") ||
        card.querySelector('[data-count="1"]'));
    },picks.length);
    assert.deepEqual(await cards.evaluateAll(els=>els.map(el=>el.dataset.sku)),picks);
    for (const [i,sku] of picks.slice(0,3).entries()) {
      const stand = p.locator(".showroom-stand-product").nth(i);
      assert.equal(await stand.getAttribute("href"),new URL(path(lang,"/product/"+find(sku).slug)).pathname);
      const label=stand.locator(".stand-price");
      assert.ok(await label.isVisible());
      assert.equal((await label.textContent()).trim(),price(find(sku).price));
    }
    const categories=await p.locator("#categories [data-category-tile]").evaluateAll(els=>els.map(el=>el.href));
    assert.equal(new Set(categories).size,6);
    assert.ok(categories.includes(path(lang,"/shop?need=kitchen")));
    assert.ok(categories.every(url=>url.startsWith(path(lang,"/shop?"))));
    for (const [i,sku] of picks.entries()) {
      const card = cards.nth(i);
      const sizes = selected.filter(pack=>pack.familyId===find(sku).familyId);
      const buttons = card.locator("button[aria-pressed]");
      assert.equal(await card.locator("[data-count]").getAttribute("data-count"),String(sizes.length));
      // Change the first size and buy it before saved lines are available.
      for (const pack of sizes.sort((a,b)=>Number(a.sku===sku)-Number(b.sku===sku))) {
        if (sizes.length>1) {
          await buttons.filter({hasText:pack.packSize}).tap();
          await p.waitForFunction(([i,sku])=>document.querySelectorAll(".showroom-shelf-card article")[i].dataset.sku===sku,[i,pack.sku]);
        }
        assert.equal(await card.locator("a").first().getAttribute("href"),new URL(path(lang,"/product/"+pack.slug)).pathname);
        added+=await add(p,card,pack);
        if (added===1) release();
      }
    }
    await p.setViewportSize({width:820,height:1180});
    const row=p.locator(".surfex-buy");
    assert.equal(await row.locator("a").getAttribute("href"),new URL(path(lang,"/product/"+find(surfex).slug)).pathname);
    added+=await add(p,row,find(surfex));
    const saved=await read(p);
    assert.equal(saved.reduce((n,l)=>n+l.quantity,0),1+added);
    assert.deepEqual(calls,["?mode=packs&sku="+cart(1)[0].sku]);
    await p.goto(path(lang,"/cart"));
    const rows=p.locator(".cart-lines .cart-line");
    await rows.nth(saved.length-1).waitFor();
    assert.equal(await rows.count(),saved.length);
    let subtotal=0;
    for(const [i,line] of saved.entries()) {
      const pack=find(line.sku);
      const row=rows.nth(i);
      assert.equal(await row.locator(".cart-name").getAttribute("href"),new URL(path(lang,"/product/"+pack.slug)).pathname);
      const total=pack.price*line.quantity;
      const amount=await row.locator(".cart-amount .purchase-price").textContent();
      assert.equal(amount.replace(/\s/g,""),price(total).replace(/\s/g,""));
      subtotal+=total;
    }
    const sum=await p.locator("[data-checkout-bar] .purchase-price").textContent();
    assert.equal(sum.replace(/\s/g,""),price(subtotal).replace(/\s/g,""));
    assert.deepEqual(await read(p),saved);
    assert.deepEqual(calls.slice(1),["?mode=packs"+saved.map(l=>"&sku="+l.sku).join("")]);
    await p.waitForLoadState("networkidle");
    return expected.length+"/"+products.length+" records, "+selected.length+" sizes, "+added+" Adds including Surfex";
  } finally {release()}
}

// Isolated stored confirmation. No checkout action or tracking request.
export async function mergedReceipt(p,lang) {
  const orderNumber="TEST-LOCAL-123";
  const snapshot={name:"Local fixture",phone:"0712000000",order:{
    orderNumber,subtotalTzs:12345,totalTzs:12345,deliveryFeeTzs:0,
    zoneName:"Test area",address:"Test street",paymentPreference:"cash_on_delivery",
    items:[{sku:"TEST-PAST",name:"Receipt fixture",packSize:"500ml",quantity:1,lineTotal:12345}],
  }};
  for(const route of ["/cart","/checkout"]) assert.deepEqual(await records(path(lang,route)),[]);
  await p.addInitScript(receipt=>{
    if (!sessionStorage.getItem("jojo-usafi.receipt.v1"))
      sessionStorage.setItem("jojo-usafi.receipt.v1",JSON.stringify(receipt));
  },snapshot);
  const requests=[];
  let release;
  const gate=new Promise(resolve=>{release=resolve});
  await p.route(endpoint+"**",async r=>{
    requests.push(new URL(r.request().url()).search);
    await gate;
    if (requests.length===1) return r.fulfill({status:503,body:"unavailable"});
    return r.fallback();
  });
  const check=async()=>{
    const confirmation=p.locator('[data-qa-anchor="checkout-confirmation"]');
    await confirmation.waitFor();
    assert.equal(await confirmation.locator('[data-qa-anchor="order-number"]').innerText(),orderNumber);
    const summary=await confirmation.locator(".receipt-summary").innerText();
    assert.match(summary,/Receipt fixture/);
    assert.match(summary,/12,345/);
    const controls=p.locator("#checkout-form,[data-checkout-bar],main [data-shelf]");
    // Chromium can retain a hidden streamed form for a frame after the
    // receipt appears. It must never be visible and must unmount.
    assert.equal(await controls.filter({visible:true}).count(),0);
    await controls.first().waitFor({state:"detached"});
    assert.equal(await controls.count(),0);
    assert.deepEqual(await read(p),cart(1));
  };
  try {
    await p.goto(path(lang,"/checkout#received"),{waitUntil:"domcontentloaded"});
    await check();
    const response=p.waitForResponse(r=>r.url().startsWith(endpoint));
    release();
    assert.equal((await response).status(),503);
    await p.waitForTimeout(250);
    await check();
    const success=p.waitForResponse(r=>r.url().startsWith(endpoint));
    await p.reload();
    assert.equal((await success).status(),200);
    await check();
    assert.deepEqual(requests,Array(2).fill("?mode=packs&sku="+cart(1)[0].sku));
    return "stored receipt survives pending and failed cart lookup and reload without clearing the cart";
  } finally { release() }
}
