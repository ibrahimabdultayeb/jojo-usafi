import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { origin } from "./local.mjs";
import { owner } from "./owner.mjs";

const browser = await chromium.launch();
try {
  const context = await browser.newContext();
  await owner(context);
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    return [origin,"http://127.0.0.1:54321"].includes(url.origin) ? route.continue() : route.abort();
  });
  await Promise.all([1440,390].map(async width => {
    if (process.argv[2] && Number(process.argv[2]) !== width) return;
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror",e=>errors.push(e.name));
    await page.setViewportSize({width,height:width===390?844:900});
    page.setDefaultTimeout(12000);
    const el = s=>page.locator(s);
    const toolbar = el("[data-admin-toolbar]");
    const search = toolbar.locator("input[type=search]");
    const trigger = toolbar.locator("button[aria-haspopup]");
    const panel = toolbar.getByRole("dialog");
    const wait = ms=>page.waitForTimeout(ms);
    async function visit(path) {
      console.log(width,path);
      await page.goto(origin+"/admin/"+path,{waitUntil:"domcontentloaded"});
      await search.waitFor();
      await wait(330);
    }
    async function shot(name) {
      await wait(450);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth));
      const bytes=await page.screenshot({path:fileURLToPath(new URL(name+"-"+width+".jpg",import.meta.url)),quality:84});
      assert(bytes.length<1500000);
    }
    async function enter(q) {
      await search.fill(q);
      await page.waitForURL(url=>url.searchParams.get("q")===q);
      await wait(250);
    }
    async function back(link, name) {
      await link.scrollIntoViewIfNeeded();
      const url = page.url();
      const before = await page.evaluate(()=>scrollY);
      const href = await link.getAttribute("href");
      await link.click();
      await page.waitForURL(origin+href);
      await page.locator(".admin-page").first().waitFor();
      await wait(600);
      await page.goBack();
      await page.waitForURL(url);
      await search.waitFor();
      await wait(800);
      const after = await page.evaluate(()=>scrollY);
      console.log(name,"position",before,after);
      assert(Math.abs(before-after)<4);
      await shot(name);
    }
    await visit("more/media");
    await enter("EP14-A02");
    await trigger.click();
    await panel.getByLabel("With photos").check();
    await shot("media-selected");
    await page.keyboard.press("Escape");
    assert(await trigger.evaluate(e=>document.activeElement===e));
    await back(el(".inventory-manage").filter({hasText:"Manage photo"}).first(),"media-back");
    assert.equal(await search.inputValue(),"EP14-A02");
    assert.equal(new URL(page.url()).searchParams.get("filter"),"photos");
    await trigger.click();
    assert(await panel.getByLabel("With photos").isChecked());
    await page.keyboard.press("Escape");

    await visit("products");
    await enter("EP01-A02");
    await back(el(".admin-product-row").first(),"products-back");
    assert.equal(await search.inputValue(),"EP01-A02");
    await visit("products");
    await trigger.click();
    await panel.getByLabel("Product code",{exact:true}).check();
    await page.keyboard.press("Escape");
    await page.getByRole("button",{name:"Next",exact:true}).click();
    await page.waitForURL(url=>url.searchParams.get("page")==="2" && url.searchParams.get("sort")==="sku");
    const row=el(".admin-product-row").nth(16);
    await row.evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}));
    await wait(350);
    assert(await page.evaluate(()=>scrollY>0));
    await back(row,"products-page-two");
    await visit("inventory");
    assert(await el(".inventory-quantities").first().locator("dt,dd").evaluateAll(items=>
      items.length===8 && items.every(e=>getComputedStyle(e).textAlign==="center" && getComputedStyle(e).fontVariantNumeric==="tabular-nums")));
    await shot("inventory");
    await trigger.click();
    await page.keyboard.press("Shift+Tab");
    assert(await panel.evaluate(e=>e.contains(document.activeElement)));
    await page.keyboard.press("Tab");
    await page.keyboard.press("ArrowDown");
    assert(await panel.evaluate(e=>e.contains(document.activeElement)));
    await panel.getByLabel("Low stock",{exact:true}).check();
    await panel.getByLabel("In stock",{exact:true}).check();
    await panel.getByRole("group",{name:"Brand"}).getByRole("checkbox").first().check();
    await panel.evaluate(e=>e.scrollTop=e.scrollHeight);
    await panel.getByLabel("Lowest stock first").check();
    assert.equal(await panel.locator("input[type=radio]:checked").count(),1);
    assert.equal(await trigger.innerText(),"3");
    await panel.evaluate(e=>e.scrollTop=0);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
    await shot("filters");
    await panel.evaluate(e=>e.scrollTop=e.scrollHeight);
    await shot("sorting");
    await search.click();
    assert.equal(await trigger.getAttribute("aria-expanded"),"false");
    await panel.waitFor({state:"hidden"});
    await toolbar.getByRole("button",{name:"Remove Low stock"}).click();
    assert.equal(await trigger.innerText(),"2");
    await toolbar.getByRole("button",{name:"Clear all"}).click();
    await page.waitForURL(origin+"/admin/inventory");
    await visit("orders");
    await trigger.click();
    await panel.getByLabel("New order",{exact:true}).check();
    await panel.getByLabel("Awaiting confirmation",{exact:true}).check();
    await panel.getByLabel("Unpaid",{exact:true}).check();
    await panel.getByLabel("Paid",{exact:true}).check();
    await panel.evaluate(e=>e.scrollTop=0);
    await shot("orders");
    await panel.getByLabel("New order",{exact:true}).uncheck();
    await panel.getByLabel("Awaiting confirmation",{exact:true}).uncheck();
    await page.keyboard.press("Escape");
    const order=el(".admin-order-number:visible").first();
    await back(order,"orders-back");
    for (const path of ["customers","more/activity","order-issues","more/staff"]) {
      await visit(path);
      await trigger.click();
      await panel.waitFor();
      await shot(path.split("/").pop());
    }
    await page.emulateMedia({reducedMotion:"reduce"});
    await visit("products?lang=sw&filter=missing-cost");
    await trigger.click();
    assert.equal(await panel.getAttribute("aria-label"),"Vichujio na mpangilio");
    assert.equal(await panel.evaluate(e=>getComputedStyle(e).transitionProperty),"none");
    await shot("products-sw");
    assert.deepEqual(errors,[]);
    await page.close();
    console.log("PASS",width);
  }));
} finally { await browser.close(); }
