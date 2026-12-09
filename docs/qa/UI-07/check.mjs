import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const browser=await chromium.launch({headless:true});
const root=path.resolve("docs/qa/UI-07");
const evidence=path.resolve(process.env.UI07_EVIDENCE_DIR || "docs/qa/UI-07");
fs.mkdirSync(evidence,{recursive:true});
const url=pathToFileURL(path.join(root,"render/index.html")).href;
const key="jojo.checkout-attempt.v1";
const results=[];
async function open(locale, blocked=false) {
  const context=await browser.newContext({viewport:{width:390,height:900},reducedMotion:"reduce"});
  if(blocked) await context.addInitScript(()=>{Object.defineProperty(window,"sessionStorage",{get(){throw Error("Mock storage denied");}});});
  const page=await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[];page.on("pageerror",error=>errors.push(error.message));
  await page.goto(url+"?locale="+locale);
  await page.locator("#fullName").waitFor();
  return {page,context,errors};
}
const place=page=>page.locator('[data-qa-anchor="checkout-place-order"]');
const recover=page=>page.locator('[data-qa-anchor="checkout-recover"]');
async function fill(page) {
  await page.locator("#fullName").fill("Fixture Customer");
  await page.locator("#phone").fill("0712345678");
  await page.locator("#email").fill("fixture@example.com");
  await page.locator("#zoneSlug").selectOption("fixture-zone");
  await page.locator("#address").fill("Original fixture address");
  await page.locator("#instructions").fill("Original instructions");
  await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-place-order"]').disabled);
}
async function returned(page) {
  await page.locator('[data-qa-anchor="order-number"]').waitFor();
  assert.match(await page.locator("body").innerText(),/Saved fixture product/);
  assert.match(await page.locator("body").innerText(),/12,345/);
  assert.doesNotMatch(await page.locator("body").innerText(),/99,999/);
  assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),key),null);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem("mock.cleared")),"yes");
}
async function image(page,name) {
  const file=path.join(evidence,name+".jpg");
  // Capture the relevant screen, not a long form containing unrelated draft sections.
  await page.screenshot({path:file,type:"jpeg",quality:70,fullPage:false});
  assert.ok(fs.statSync(file).size<150000);
}
async function finish(test,name,locale) {
  assert.deepEqual(test.errors,[]);
  assert.equal(await test.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  results.push({name,locale,passed:true});
  await test.context.close();
}
try {
for(const locale of ["en","sw"]) {
  for(const [mode,code,uncertain] of [
    ["lost","CHECKOUT_UNCERTAIN",true], ["invalid","ATTEMPT_KEY_INVALID",true],
    ["conflict","ATTEMPT_CONFLICT",true], ["validation","VALIDATION_ERROR",false],
    ["rejected","CHECKOUT_REJECTED",false],
  ]) {
    const test=await open(locale),{page}=test;
    await fill(page);await page.evaluate(mode=>{window.ui07.mode=mode;},mode);
    await place(page).click();
    const feedback=page.locator('form div[tabindex="-1"]');
    await feedback.waitFor();
    const failed=locale==="en"?"We could not complete that order":"Hatukuweza kukamilisha agizo hilo";
    const neutral=locale==="en"?"Your order needs checking":"Agizo lako linahitaji kukaguliwa";
    assert.equal(await feedback.locator("p").first().innerText(),uncertain?neutral:failed,code+" heading");
    assert.equal(await feedback.getAttribute("role"),uncertain?"status":"alert",code+" role");
    if(uncertain) assert.ok(!(await feedback.innerText()).includes(failed),code+" must not claim failure");
    if(code==="CHECKOUT_UNCERTAIN") {
      await feedback.scrollIntoViewIfNeeded();
      await image(page,"uncertain-"+locale);
    }
    await finish(test,"truthful heading and role: "+code,locale);
  }
  // Commit without returning, double submission, refresh, empty basket and failed quote.
  {
    const test=await open(locale), {page}=test;
    await fill(page);
    await page.evaluate(()=>{window.ui07.mode="hold";});
    await place(page).dblclick();
    await page.evaluate(()=>{const form=document.querySelector("form");form.requestSubmit();form.requestSubmit();});
    await page.waitForFunction(()=>window.ui07.calls.length===1);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),1);
    const saved=await page.evaluate(key=>JSON.parse(sessionStorage.getItem(key)),key);
    assert.equal(saved.intent.locale,locale);
    const original=await page.evaluate(()=>window.ui07.calls[0]);
    await page.evaluate(()=>sessionStorage.setItem("mock.empty","yes"));
    await page.reload();
    await recover(page).waitFor();
    assert.equal(await page.evaluate(()=>document.activeElement?.id),"attempt-recovery-title");
    await page.evaluate(()=>{window.ui07.quote="fail";});
    assert.equal(await place(page).isDisabled(),true);
    await page.locator('[data-qa-anchor="checkout-recovery"]').scrollIntoViewIfNeeded();
    await image(page,"recovery-"+locale);
    await recover(page).click();
    await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.calls[0]),original);
    assert.deepEqual(await page.evaluate(()=>window.ui07.replayed),[true]);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),0);
    await finish(test,"refresh/double-click/empty-cart recovery",locale);
  }
  // Lost response after commit; change draft and locale, then zero-stock replay.
  {
    const test=await open(locale),{page}=test;
    await fill(page);
    await page.evaluate(()=>{window.ui07.mode="lost";});
    await place(page).click();
    await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-recover"]').disabled);
    const original=await page.evaluate(()=>window.ui07.calls[0]);
    await page.locator("#address").fill("Changed draft must not be sent");
    await page.goto(url+"?locale="+(locale==="en"?"sw":"en"));
    await recover(page).waitFor();
    await page.evaluate(()=>{window.ui07.quote="zero";});
    await page.locator("#instructions").fill("Changed draft again");
    // Trigger a fresh quote after selecting a zone again.
    await page.locator("#zoneSlug").selectOption("");
    await page.locator("#zoneSlug").selectOption("fixture-zone");
    await page.waitForFunction(()=>window.ui07.quoteCalls.includes("zero"));
    assert.equal(await place(page).isDisabled(),true);
    await recover(page).click();
    await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.calls[0]),original);
    assert.deepEqual(await page.evaluate(()=>window.ui07.replayed),[true]);
    assert.equal(await page.evaluate(()=>Object.keys(JSON.parse(sessionStorage.getItem("mock.orders"))).length),1);
    await page.evaluate(()=>window.scrollTo(0,0));
    await image(page,"confirmation-"+(locale==="en"?"sw":"en"));
    await finish(test,"network loss/locale change/zero-stock replay",locale);
  }
  // Validation allows same-key edits; conflict offers choices without automatic dispatch.
  {
    const test=await open(locale),{page}=test;
    await fill(page);
    await page.evaluate(()=>{window.ui07.mode="validation";});
    await place(page).click();
    await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-place-order"]').disabled);
    const original=await page.evaluate(()=>window.ui07.calls[0]);
    await page.locator("#address").fill("Corrected fixture address");
    await page.evaluate(()=>{window.ui07.mode="conflict";});
    await place(page).click();
    await page.locator('[data-qa-anchor="checkout-new-order"]').waitFor();
    assert.equal(await page.evaluate(()=>window.ui07.calls.length),2);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),1);
    assert.equal(await place(page).isDisabled(),true);
    assert.equal(await page.evaluate(()=>window.ui07.calls[1].attemptKey),original.attemptKey);
    await page.locator('[data-qa-anchor="checkout-recovery"]').scrollIntoViewIfNeeded();
    await image(page,"conflict-"+locale);
    await page.evaluate(()=>{window.ui07.mode="success";});
    await recover(page).click();
    await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.calls[2]),original);
    await finish(test,"same-key correction/conflict/original recovery",locale);
  }
  // Explicit new-order choice ends the old attempt, but mints only on the next submit.
  {
    const test=await open(locale),{page}=test;
    await fill(page);
    await page.evaluate(()=>{window.ui07.mode="conflict";});
    await place(page).click();
    const choice=page.locator('[data-qa-anchor="checkout-new-order"]');
    await choice.waitFor();
    const oldKey=await page.evaluate(()=>window.ui07.calls[0].attemptKey);
    await choice.click();
    assert.equal(await page.evaluate(key=>sessionStorage.getItem(key),key),null);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),1);
    await page.evaluate(()=>{window.ui07.mode="success";});
    await place(page).click();await returned(page);
    assert.notEqual(await page.evaluate(()=>window.ui07.calls[1].attemptKey),oldKey);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),2);
    await finish(test,"explicit new-order choice",locale);
  }
  {
    const test=await open(locale,true),{page}=test;
    await page.locator('[role="alert"]').waitFor();
    assert.equal(await place(page).isDisabled(),true);
    assert.equal(await page.evaluate(()=>window.ui07.calls.length),0);
    assert.equal(await page.evaluate(()=>window.ui07.uuidCount),0);
    await finish(test,"unavailable sessionStorage blocks submit",locale);
  }
  // Failed fresh quote with a populated cart must not block recovery.
  {
    const test=await open(locale),{page}=test;
    await fill(page);await page.evaluate(()=>{window.ui07.mode="lost";});
    await place(page).click();
    await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-recover"]').disabled);
    await page.evaluate(()=>{window.ui07.quote="fail";window.ui07.mode="success";});
    await page.locator("#zoneSlug").selectOption("");
    await page.locator("#zoneSlug").selectOption("fixture-zone");
    await page.waitForFunction(()=>window.ui07.quoteCalls.includes("fail"));
    assert.equal(await place(page).isDisabled(),true);
    await recover(page).focus();await recover(page).press("Enter");await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.replayed),[true]);
    await finish(test,"failed-quote keyboard recovery",locale);
  }
  // Storage write failures at submit do not dispatch even if the initial probe succeeded.
  {
    const test=await open(locale),{page}=test;
    await fill(page);
    await page.evaluate(()=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){if(k==="jojo.checkout-attempt.v1")throw Error("Mock quota");return set.call(this,k,v);};
    });
    await place(page).click();await page.locator('[role="alert"]').waitFor();
    assert.equal(await place(page).isDisabled(),true);
    assert.equal(await page.evaluate(()=>window.ui07.calls.length),0);
    await finish(test,"write failure before dispatch",locale);
  }
  // A placement timeout can still be a committed order; retry keeps the saved identity.
  {
    const test=await open(locale),{page}=test;
    await page.clock.install();await fill(page);
    await page.evaluate(()=>{window.ui07.mode="hold";});
    await place(page).click();
    await page.waitForFunction(()=>window.ui07.calls.length===1);
    const original=await page.evaluate(()=>window.ui07.calls[0]);
    await page.clock.fastForward(20001);
    await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-recover"]').disabled);
    await page.evaluate(()=>{window.ui07.mode="success";});
    await recover(page).click();await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.calls[1]),original);
    assert.deepEqual(await page.evaluate(()=>window.ui07.replayed),[true]);
    await finish(test,"timeout after commit",locale);
  }
  // Invalid-key response restores the saved key instead of deleting or rotating it.
  {
    const test=await open(locale),{page}=test;
    await fill(page);await page.evaluate(()=>{window.ui07.mode="invalid";});
    await place(page).click();
    await page.waitForFunction(()=>!document.querySelector('[data-qa-anchor="checkout-recover"]').disabled);
    const original=await page.evaluate(()=>window.ui07.calls[0]);
    await page.evaluate(()=>{window.ui07.mode="success";});
    await recover(page).click();await returned(page);
    assert.deepEqual(await page.evaluate(()=>window.ui07.calls[1]),original);
    await finish(test,"invalid key preserves saved identity",locale);
  }
  {
    const test=await open(locale),{page}=test;
    await fill(page);await page.evaluate(()=>{window.ui07.mode="conflict";});
    await place(page).click();await recover(page).waitFor();
    for(const width of [390,430,768,1024,1440,1920,3440]) {
      await page.setViewportSize({width,height:900});
      await page.locator('[data-qa-anchor="checkout-recovery"]').scrollIntoViewIfNeeded();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      for(const anchor of ["checkout-recover","checkout-new-order"]) {
        const button=page.locator('[data-qa-anchor="'+anchor+'"]');
        const box=await button.boundingBox();
        assert.ok(box && box.width>0 && box.x>=0 && box.x+box.width<=width);
        await button.focus();
        assert.equal(await button.evaluate(el=>el===document.activeElement),true);
      }
    }
    await finish(test,"recovery choices fit seven widths and accept keyboard focus",locale);
  }
}
fs.writeFileSync(path.join(evidence,"browser-results.json"),JSON.stringify(results,null,2)+"\n");
console.log(JSON.stringify(results,null,2));
} finally {await browser.close();}
