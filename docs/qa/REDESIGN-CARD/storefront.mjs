import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { fileURLToPath } from "node:url";
import { origin,localOnly } from "./loopback.mjs";

const root=fileURLToPath(new URL(".",import.meta.url));
async function exerciseBar(page,selector,label) {
  const bar=page.locator(selector+" [data-open]:visible").filter({has:page.locator(":scope > button:enabled")}).first();
  await bar.waitFor();
  await bar.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await page.waitForTimeout(300);
  const initial=await bar.boundingBox();
  const plus=bar.locator(":scope > button");
  const before=await bar.getAttribute("data-open");
  assert.equal(before,"false",label);
  assert.ok(initial.height===44 && initial.width>=88,label+" "+JSON.stringify(initial));
  await plus.click({timeout:5000});
  assert.equal(await bar.getAttribute("data-open"),"true",label);
  const after=await bar.boundingBox();
  assert.ok(Math.abs(initial.y-after.y)<=.5 && initial.height===after.height && initial.width===after.width,label+" moved");
  await bar.locator("div button").click();
  assert.equal(await bar.getAttribute("data-open"),"false",label);
  console.log("PASS",label,Math.round(initial.width));
}
function measure(cards,count) {
  const box=el=>el.getBoundingClientRect();
  const errors=[];
  const first=box(cards[0]);
  let row;
  let columns=0;
  let max=0;
  for(const [i,card] of cards.entries()){
    const b=box(card);
    max=Math.max(max,b.height);
    if(Math.abs(first.top-b.top)<.5) columns++;
    const get=s=>card.querySelector(s);
    const price=box(get('[data-size=regular]'));
    const bar=box(get("[data-open]"));
    const tag=get("[data-note]");
    const name=get("a[aria-label]");
    const sizes=[...card.querySelectorAll("[aria-pressed], [role=combobox]")].filter(el=>el.offsetWidth);
    const last=sizes.at(-1);
    if(tag.scrollWidth>tag.clientWidth+1) errors.push("tag "+tag.innerText);
    if(last && box(last).right>price.left+.5) errors.push("collision "+card.dataset.sku);
    if(price.right>b.right+.5 || price.bottom>bar.top+.5) errors.push("price "+card.dataset.sku);
    if(last && box(last).bottom>bar.top+.5) errors.push("touch");
    if(bar.width<box(name).width-.5) errors.push("width");
    if(name.scrollHeight>name.clientHeight+1 && count<=2) errors.push("name");
    const tracks=[b.y,b.height,bar.y,price.y,box(name).y];
    if(i%count===0) row=tracks;
    else if(tracks.some((v,j)=>Math.abs(v-row[j])>.5)) errors.push("alignment "+card.dataset.sku);
  }
  return {columns,width:first.width,max,errors:[...new Set(errors)]};
}
async function visit(browser,engine,lang) {
  const page=await browser.newPage({viewport:{width:390,height:900},hasTouch:true,isMobile:engine===webkit,reducedMotion:"reduce",serviceWorkers:"block"});
  await localOnly(page,engine);
  page.setDefaultTimeout(12000);
  await page.addInitScript(language=>{
    if (location.protocol === "about:") return;
    localStorage.setItem("jojo-usafi.locale.v1",language);
    sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
  },lang);
  const go=async path=>{
    await page.goto(origin+(lang==="sw"?"/sw":"")+path,{waitUntil:"domcontentloaded",timeout:45000});
    await page.locator("[data-open]:visible > button[aria-busy=false]").first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(250);
  };
  const resize=async width=>{
    await page.setViewportSize({width,height:900});
    await page.waitForFunction(w=>innerWidth===w,width);
    await page.waitForTimeout(250);
  };
  try{
    console.log(engine.name(),lang);
    await go("/shop");
    const cards=page.locator("article[data-family]:visible");
    await exerciseBar(page,"article[data-family]","Shop");
    for(const w of [320,360,390,430,768,820,1024,1180,1440,1920]) {
      await resize(w);
      const start=w<600?1:w<1024?2:3;
      const options=page.locator("[data-band]:visible button");
      await options.first().waitFor();
      const n=await options.count();
      assert.equal(n,w===320?2:3,"density options "+w);
      for(let i=0;i<n;i++){
        const count=start+i;
        const btn=options.nth(i);
        if(await btn.getAttribute("aria-pressed")!=="true") await btn.click();
        await page.waitForTimeout(280);
        const data=await cards.evaluateAll(measure,count);
        console.log("Shop",w,count,JSON.stringify(data));
        if(data.columns!==count || data.errors.length || (w===390 && data.max>(count===3?180.5:235))) process.exitCode=1;
        if(engine===chromium && lang==="en" && (w===390 || w===1440)){
          const card=cards.first();
          await card.evaluate(el=>el.scrollIntoView({behavior:"instant",block:"center"}));
          await page.waitForTimeout(250);
          const a=await card.boundingBox(),z=await cards.nth(count-1).boundingBox();
          await page.screenshot({clip:{x:a.x-4,y:a.y-4,width:z.x+z.width-a.x+8,height:a.height+8},path:root+"shop-"+w+"-"+count+".png"});
        }
      }
    }
    for(const w of [390,768,1440]){
      await page.waitForLoadState("networkidle");
      await page.goto("about:blank");
      await page.setViewportSize({width:w,height:900});
      await go(lang==="sw"?"":"/");
      await exerciseBar(page,".showroom-shelf-card","Home "+w);
      if(w<1024){
        await exerciseBar(page,".surfex-buy","Surfex "+w);
        await page.locator('[data-qa-anchor="search-toggle"]:visible').first().click();
        await page.locator(".nav-search-surface input").fill("multix");
        await exerciseBar(page,".quick-product","search "+w);
      }
      await page.waitForLoadState("networkidle");
      await go("/product/ozone-liquid-laundry-detergent-white-breeze-1500ml");
      await exerciseBar(page,w<1024?'[data-pdp=rail] [data-family]':'.product-tile',"Goes Well With "+w);
    }
  }catch(e){
    console.error(e.message.slice(0,1200));
    await page.screenshot({path:"tmp/card23/"+engine.name()+lang+".png"});
    process.exitCode=1;
  }finally{await page.close()}
}
for(const engine of [chromium,webkit]){
  if(process.argv[2] && process.argv[2]!==engine.name()) continue;
  const browser=await engine.launch();
  try{
    for(const lang of ["en","sw"]) if (!process.argv[3] || process.argv[3]===lang) await visit(browser,engine,lang);
  }finally{await browser.close()}
}
