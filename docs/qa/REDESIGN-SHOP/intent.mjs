// Hold the actual split modules to separate first-tap and network behavior.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { readFileSync, readdirSync } from "node:fs";

const base="http://127.0.0.1:3404", db="http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
const dir=".next/static/chunks/";
const chunks=readdirSync(dir).filter(name=>/^\d+\.[a-f\d]+\.js$/.test(name));
const find=word=>chunks.find(name=>readFileSync(dir+name,"utf8").includes(word));
const tabs=find("shop-filter-tabs"), fields=find("shop-category");
assert.ok(tabs && fields && tabs!==fields,"Check the two production chunks");
const browser=await chromium.launch();
try {
  for(const lang of ["en","sw"]) {
    const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,serviceWorkers:"block"});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(9000);
    await page.addInitScript(l=>{
      localStorage.setItem("jojo-usafi.locale.v1",l);
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP20-A09",quantity:1}]));
    },lang);
    let release, requested=0, waiting=false, restored=false;
    const gate=new Promise(resolve=>{release=resolve;});
    await page.route("**/*",async r=>{
      const url=new URL(r.request().url());
      if(![base,db].includes(url.origin)) return r.abort();
      if(url.pathname.endsWith(tabs)) { waiting=true; await gate; }
      if(url.pathname==="/api/shelf") { await gate; restored=true; }
      if(url.pathname.endsWith(fields)) {
        requested++;
        if(lang==="sw" && requested===1) return r.abort();
        await new Promise(resolve=>setTimeout(resolve,900));
      }
      return r.continue();
    });
    await page.goto(base+(lang==="sw"?"/sw":"")+"/shop",{waitUntil:"domcontentloaded"});
    const card=page.locator("[data-shop-grid] > [data-family]").first();
    const add=card.locator('button[aria-busy=false]:enabled:not([inert] *)');
    await add.waitFor();
    const sku=await card.getAttribute("data-sku");
    const box=await add.boundingBox();
    const centre=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    await centre();
    const saved=()=>page.evaluate(sku=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")).find(l=>l.sku===sku)?.quantity,sku);
    await page.waitForFunction(sku=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")).some(l=>l.sku===sku && l.quantity===1),sku);
    assert.ok(waiting && !restored);
    assert.equal(requested,0);
    assert.ok(await page.locator(".shop-bar nav").isVisible());
    const feet=await card.boundingBox();
    // The new shorter cards put a third row within the activation margin.
    await page.waitForFunction(() => {
      const cards=[...document.querySelectorAll("[data-shop-grid] > [data-family]")];
      return cards.length===12 && cards.every(card=>!!card.querySelector("img")===(card.getBoundingClientRect().top<=innerHeight+144));
    });
    assert.equal(await page.locator("[data-shop-grid] > [data-family] img").count(),6);
    release();
    await page.locator(".shop-filter-tabs button").first().waitFor();
    await page.waitForTimeout(400);
    assert.ok(restored);
    assert.equal(await saved(),1);
    assert.deepEqual(await card.boundingBox(),feet);
    await centre();
    await page.waitForTimeout(350);
    assert.equal(await saved(),2);
    const open=page.locator(".shop-sheet-trigger"), dialog=page.locator("dialog[open].bottom-sheet");
    await open.tap();
    await dialog.waitFor();
    if(lang==="sw") {
      await dialog.getByRole("button",{name:"Jaribu Tena"}).tap();
    } else {
      await dialog.locator('[aria-busy=true]').first().waitFor();
      await page.goBack();
      await dialog.waitFor({state:"hidden"});
      assert.equal(await page.evaluate(()=>document.documentElement.style.overflow),"");
      await open.tap();
    }
    await dialog.locator("fieldset").first().waitFor();
    assert.equal(await dialog.locator("input[type=checkbox]").count(),8);
    await page.keyboard.press("Escape");
    await dialog.waitFor({state:"hidden"});
    const last=page.locator("[data-shop-grid] > [data-family]").last();
    await last.evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}));
    await last.locator("[data-open] > button[aria-busy=false]").waitFor();
    await last.locator("img").waitFor();
    assert.ok(await last.locator("img").count());
    assert.deepEqual(errors,[]);
    console.log(lang,"first Add during delayed restore, repeat tap, filter, scroll passed");
    await page.close();
  }
} finally {await browser.close();}
