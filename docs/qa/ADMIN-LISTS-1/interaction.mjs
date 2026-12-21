import { session, url, out } from "./browser.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const {page,browser}=await session("owner");
const evidence={};
const wait = async fn=>{
  await Promise.all([page.waitForResponse(r=>r.url().includes("/records?")),fn()]);
  await page.locator("[data-results][aria-busy=false]").waitFor();
  await page.waitForTimeout(380);
};
const params=()=>new URL(page.url()).searchParams;
try {
  // Keep the real request pending to verify the slow state and recovery.
  let release;
  const gate = new Promise(resolve=>{release=resolve});
  await page.route("**/reorder/records?*",async route=>{await gate;await route.continue()},{times:1});
  await page.goto(url+"?lang=en");
  await page.locator('.admin-route-loading[data-slow=true]').waitFor({timeout:20000});
  assert.equal(await page.locator("[data-sku]").count(),0);
  release();
  await page.locator("[data-sku]").first().waitFor();
  evidence.slow="Delayed the first local response past the slow-loader threshold, then released it";
  const middle=[];
  for (const per of [10,25,50,100]) {
    const pageNumber=Math.ceil(Math.ceil(201/per)/2);
    await wait(()=>page.goto(url+"?per="+per+"&page="+pageNumber+"&sort=sku&lang=sw"));
    const first=await page.locator("[data-sku]").first().getAttribute("data-sku");
    assert.equal(first,"AL-"+String((pageNumber-1)*per+1).padStart(3,"0"));
    assert.equal(await page.locator("[data-sku]").count(),per);
    middle.push({per,pageNumber,first});
  }
  evidence.middle=middle;
  const initial = await page.request.get(url+"?page=3&lang=en");
  assert(initial.ok());
  const html = await initial.text();
  assert(!/AL-\d{3}/.test(html));
  evidence.initial = "No fixture SKUs embedded in server page";
  await wait(()=>page.goto(url+"?page=3&lang=en"));
  await page.waitForTimeout(500);
  evidence.sidebar = await page.evaluate(async()=>{
    const samples=[];
    const toggle=document.querySelector(".admin-sidebar-toggle");
    for(let i=0;i<2;i++) {
      const start=performance.now();
      toggle.click();
      while(performance.now()-start<550) {
        await new Promise(resolve=>requestAnimationFrame(resolve));
        const nodes=[toggle,document.querySelector(".admin-sidebar .admin-avatar"),...document.querySelectorAll(".admin-sidebar nav a svg")];
        samples.push(nodes.map(node=>node.getBoundingClientRect().y));
      }
    }
    return {frames:samples.length,items:samples[0].length,
      maxVerticalShift:Math.max(...samples.flatMap(row=>row.map((y,i)=>Math.abs(y-samples[0][i]))))};
  });
  assert.equal(params().get("per"),"25");
  const toggle=page.locator("[data-admin-toolbar] [aria-haspopup]");
  await toggle.focus();
  await page.keyboard.press("Enter");
  const dialog=page.getByRole("dialog");
  await wait(()=>dialog.getByText("Order now",{exact:true}).click());
  assert.equal(params().get("page"),"1");
  assert.equal(params().get("urgency"),"now");
  await wait(()=>dialog.getByRole("radio",{name:"Product code"}).click());
  assert.equal(params().get("sort"),"sku");
  await page.keyboard.press("Escape");
  assert(await toggle.evaluate(el=>document.activeElement===el));
  await page.locator("[data-pager=top]").getByRole("button",{name:"Next",exact:true}).focus();
  await wait(()=>page.keyboard.press("Enter"));
  assert.equal(params().get("page"),"2");
  assert.equal(await page.locator("[data-sku]").first().getAttribute("data-sku"),"AL-101");
  evidence.keyboard="Enter, Escape, filter, sort, reset, next";
  const link=page.locator("[data-sku] a").nth(10);
  await link.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await page.waitForTimeout(450);
  const top=await page.evaluate(()=>scrollY);
  assert(top>200);
  const prior=page.url();
  await link.click();
  await page.waitForURL(/products\/AL-.*receive=1/);
  await page.waitForTimeout(800);
  await page.goBack();
  await page.waitForURL(prior);
  await page.locator("[data-sku]").first().waitFor();
  await page.waitForTimeout(850);
  evidence.scroll={top,after:await page.evaluate(()=>scrollY)};
  console.log(evidence);
  assert(Math.abs(evidence.scroll.after-top)<=2);
  await page.evaluate(()=>scrollTo(0,0));
  await page.route("**/reorder/records?*",r=>r.fulfill({status:503}),{times:1});
  await page.getByRole("searchbox").fill("AL-105");
  await page.locator("[data-results] [role=alert]").waitFor();
  assert.equal(await page.locator("[data-sku]").count(),0);
  await wait(()=>page.locator("[data-results] button").click());
  assert.equal(await page.locator("[data-sku]").getAttribute("data-sku"),"AL-105");
  evidence.retry="Simulated 503 gave an alert. Retry retained the query.";
  await wait(()=>page.goto(url+"?per=25&page=987&lang=sw"));
  assert.equal(params().get("page"),"9");
  assert.equal(await page.locator("[data-sku]").count(),1);
  evidence.clamp="987 to 9";
  await wait(()=>page.goto(url+"?per=10&page=1&view=board&lang=en"));
  await page.setViewportSize({width:390,height:890});
  await page.waitForTimeout(500);
  const track=page.getByRole("region",{name:"Board",exact:true});
  await track.hover({position:{x:100,y:30}});
  await page.mouse.wheel(325,0);
  await page.waitForTimeout(800);
  assert.equal(params().get("lane"),"now");
  evidence.snap="Horizontal wheel gesture snapped to Order now";
  const touch = await page.context().newCDPSession(page);
  await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true});
  for (let i=0;i<13;i++) {
    await touch.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:325-i*21,y:650}]});
    await page.waitForTimeout(32);
  }
  await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.waitForTimeout(800);
  assert.equal(params().get("lane"),"soon");
  evidence.swipe="Touch gesture advanced one column";
  assert(evidence.sidebar.maxVerticalShift<1);
  console.log(evidence);
} finally {
  writeFileSync(out("interaction.json"),JSON.stringify(evidence,null,2)+"\n");
  await browser.close();
}
