import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { session, out } from "./browser.mjs";
import { base } from "./local.mjs";

const {browser,page}=await session("owner",process.argv[2]);
page.setDefaultTimeout(8500);
const proof={frames:[],requests:[],actions:[],errors:[]};
const save=()=>writeFileSync(out(process.argv[2]?process.argv[2]+".json":"interaction.json"),JSON.stringify(proof,null,2)+"\n");
page.on("pageerror",err=>proof.errors.push(err.message));
const records=r=>r.url().includes("/records?");
const responses=[];
page.on("response",r=>{if(records(r)) responses.push(r)});
const bar="[data-admin-toolbar]";
const view=i=>page.getByRole("radiogroup",{name:"View",exact:true}).getByRole("radio").nth(i);
const size=page.locator(bar+" label").filter({hasText:"Per page"}).locator("select");
const top=page.locator("[data-pager=top]");
const search=page.locator(bar+" input[type=search]");
const go=n=>top.getByRole("button",{name:"Page "+n,exact:true}).click();
const settled=async()=>{
  await page.locator("[data-results][aria-busy=false]").waitFor();
  await page.waitForFunction(()=>!!document.querySelector("[data-page-frame]")&&!document.querySelector("[data-page-frame] [inert]"));
  await page.waitForTimeout(260);
};
async function update(action) {
  const index=responses.length;
  const [res]=await Promise.all([page.waitForResponse(records),action()]);
  const data=await res.json(), u=new URL(res.url()), p=u.searchParams;
  await settled();
  assert.equal(responses.length-index,1,"Expected one page request: "+u.search);
  const per=Number(p.get("per"));
  if(p.get("view")==="list") {
    assert.equal(data.rows.length,Math.min(per,data.total-(data.page-1)*per));
    assert.deepEqual(data.columns,{});
  } else {
    const field=p.get("column");
    if(field) assert.deepEqual(Object.keys(data.columns),[field]);
    else assert.equal(Object.keys(data.columns).length,3);
    for(const col of Object.values(data.columns)) assert(col.rows.length<=per);
    assert.equal(data.rows.length,0);
  }
  proof.requests.push({url:u.pathname+u.search,rows:data.rows.length,total:data.total,page:data.page,
    columns:Object.fromEntries(Object.entries(data.columns).map(([key,g])=>[key,g.rows.length]))});
  save();
  return data;
}
async function measure(label,action) {
  await page.evaluate(()=>{
    window.framesList=[];
    const box=s=>{const b=document.querySelector(s).getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
    const sample=()=>{
      const frame=document.querySelector("[data-page-frame]");
      window.framesList.push({boxes:["h1","[data-admin-toolbar]","[data-page-bar]"].map(box),
        height:frame.offsetHeight,alpha:[...frame.children].map(e=>Number(getComputedStyle(e).opacity))});
      window.raf=requestAnimationFrame(sample);
    };
    sample();
  });
  const result=await update(action);
  const rows=await page.evaluate(()=>{cancelAnimationFrame(window.raf);return window.framesList});
  const shifts=rows[0].boxes.map((a,i)=>Math.max(...rows.flatMap(r=>r.boxes[i].map((v,j)=>Math.abs(v-a[j])))));
  const heights=new Set(rows.map(r=>r.height)).size;
  const blend=rows.filter(r=>r.alpha.length===2&&r.alpha.every(a=>a>0&&a<1)).length;
  const info={label,frames:rows.length,shifts,heights,blend};
  proof.frames.push(info);save();console.log(info);
  assert(Math.max(...shifts)<1,"heading/toolbar/pager moved");
  assert(blend>0&&rows.every(r=>Math.max(...r.alpha)>0.35),"missing fade or empty frame");
  if(label.includes("reduced")) assert(heights<=2);
  else if(/size|view/.test(label))assert(heights>2);
  return result;
}
try {
for(const kind of process.argv[2]?[process.argv[2]]:["products","inventory"]) {
  const url=base+"/admin/"+kind+"?lang=en";
  const start=(params="")=>update(()=>page.goto(url+params));
  const prod=kind==="products";
  for(const width of [1440,390,2560]){
    await page.setViewportSize({width,height:width===390?880:1000});
    await start("&per=10&view=list&page=1");
    await page.waitForTimeout(500);
    const label=kind+" "+width+" ";
    await measure(label+"page",()=>go(2));
    await measure(label+"size",()=>size.selectOption("25"));
    await measure(label+"view",()=>view(1).click());
    await page.emulateMedia({reducedMotion:"reduce"});
    await measure(label+"reduced view",()=>view(0).click());
    await page.emulateMedia({reducedMotion:"no-preference"});
    const empty=await measure(label+"empty filter",()=>search.fill("zz-no-match"));
    assert.equal(empty.total,0);
    await page.getByText("No products match",{exact:true}).waitFor();
    const match=await update(()=>search.fill("L P - 2 1 3"));
    assert.equal(match.rows[0].sku,"LP-213");
    await update(()=>search.fill(""));
    if(width===1440) {
      if(prod) await measure(label+"status",()=>page.getByRole("radiogroup",{name:"Status",exact:true}).getByRole("radio").nth(2).click());
      else {
        await page.locator(bar+" button[aria-haspopup=dialog]").click();
        await page.waitForTimeout(360);
        await measure(label+"reserved",()=>page.locator(bar+" input[type=checkbox]").nth(3).check());
      }
    }
  }
  await page.setViewportSize({width:1440,height:930});
  await start("&per=10");
  for (const per of [25,50,100,10]){
    await update(()=>size.selectOption(String(per)));
    const last=Math.ceil(213/per);
    const mid=Math.ceil(last/2);
    // An address can land directly on a middle page, including an ellipsis range.
    const middle=await start("&view=list&per="+per+"&page="+mid);
    assert.equal(middle.page,mid);
    const end=await update(()=>go(last));
    assert.equal(end.page,last);
    assert.equal(end.rows.length,213-(last-1)*per);
    assert.equal(await page.locator("[data-sku]").count(),end.rows.length);
    await update(()=>go(1));
    const board=await update(()=>view(1).click());
    for (const g of Object.values(board.columns)) assert.equal(g.rows.length,Math.min(per,g.total));
    await update(()=>view(0).click());
  }
  const remembered=await start();
  assert.equal(remembered.rows.length,10);
  await update(()=>size.selectOption("25"));
  const bottom=page.locator("[data-pager=bottom]");
  await bottom.scrollIntoViewIfNeeded();
  await update(()=>bottom.getByRole("button",{name:"Page 9",exact:true}).click());
  await page.waitForTimeout(980);
  const focused=await page.evaluate(()=>document.activeElement?.getAttribute("role")==="region");
  assert(focused);
  proof.actions.push({kind,bottomPagerFocus:focused});
  async function back(board){
    const item=page.locator(board?"[data-column]":"[data-results]").first().locator("[data-sku]").nth(board?7:15);
    const link=item.locator("a").last();
    await link.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(450);
    const before=await page.evaluate(()=>scrollY),prior=page.url();
    assert(before>200);
    await link.click();
    await page.locator("#receive-stock").waitFor();
    if(board&&!prod) await page.locator("#receive-stock input[inputmode=numeric]").first().waitFor();
    const backLink=await page.locator("a.admin-back").getAttribute("href");
    assert.equal(new URL(backLink,base).href,prior);
    if(board) await page.locator("a.admin-back").click();
    else await page.goBack();
    await page.waitForURL(prior);
    await settled();await page.waitForTimeout(780);
    const after=await page.evaluate(()=>scrollY);
    proof.actions.push({kind,board,before,after,prior});
    save();
    assert(Math.abs(before-after)<=2,"Failed to restore "+before+" => "+after);
  }
  await start("&per=25&view=list&page=3&sort=sku");
  await back(false);
  await start("&per=10&view=board&page=1");
  for (const id of prod?["active","hidden","archived"]:["out","low","healthy"]){
    const lane=page.locator("[data-column="+id+"]");
    await update(()=>lane.locator("button").last().click());
    assert.equal(await lane.locator("[data-sku]").count(),20);
  }
  await back(true);
  assert.equal(await page.locator("[data-sku]").count(),60);
  await page.setViewportSize({width:390,height:880});
  await start("&view=board&per=10");
  await page.waitForTimeout(400);
  const touch=await page.context().newCDPSession(page);
  await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true});
  for(let i=0;i<13;i++){
    await touch.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:325-i*21,y:688}]});
    await page.waitForTimeout(35);
  }
  await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.waitForTimeout(800);
  const lane=new URL(page.url()).searchParams.get("lane");
  assert.equal(lane,prod?"hidden":"low");
  proof.actions.push({kind,swipe:lane});
  await touch.detach();
  await page.setViewportSize({width:1440,height:950});
  await start("&view=list&per=10");
  await page.route("**/records?*",route=>route.fulfill({status:503}),{times:1});
  await go(2);
  await page.getByText("We couldn’t load the catalogue",{exact:true}).waitFor();
  assert.equal(await page.locator("[data-sku]").count(),0);
  const recovered=await update(()=>page.getByRole("button",{name:"Try again",exact:true}).click());
  assert.equal(recovered.page,2);
  await page.waitForTimeout(350);
  assert.equal(await page.locator("[data-sku]").count(),10);
  proof.actions.push({kind,retry:true});
  save();
}
assert.deepEqual(proof.errors,[]);
console.log("PASS",proof.requests.length,"requests",proof.frames.length,"transitions");
} finally {save();await browser.close()}
