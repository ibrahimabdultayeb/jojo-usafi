// Run against the local production build. Only read the public local shelf.
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { readFileSync, writeFileSync } from "node:fs";
const api = "http://127.0.0.1:54321", base = "http://127.0.0.1:3404";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, api);
const response = await fetch(api + "/rest/v1/product_shelf?select=*", {
  headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY }, redirect: "error",
});
assert.equal(response.status, 200);
const shelf = await response.json();
const frames = JSON.parse(readFileSync("src/components/product/card-frames.json"));
const lines = shelf.filter((p,i) => p.in_stock && i%3 === 1).map(p => ({sku:p.sku,quantity:1}));
const sizes = [[320,568],[360,800],[390,844],[430,932],[844,390],[768,1024],[820,1180],
  [1023,768],[1024,768],[1180,820],[1280,800],[1440,900],[1920,1080],[2560,1440],[3440,1440]];
const browser = await chromium.launch();
const errors = [], results = [];
const out = name => new URL(name,import.meta.url);

async function measure({cols,frames}) {
  await document.fonts.ready;
  const grid = document.querySelector("[data-shop-grid]:not([inert] *)");
  const items = [...grid.children];
  const images = [...grid.querySelectorAll("img")];
  for (const img of images) img.loading = "eager";
  await Promise.all(images.map(img => img.decode()));
  const issues = [], spread = {}, states = {low:0,out:0,cart:0};
  const box = e => e.getBoundingClientRect();
  // Match the card review's baseline probe for text in chips, a picker or a single label.
  function baseline(el) {
    const marker = document.createElement("i");
    marker.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.appendChild(marker);
    const y = box(marker).top;
    marker.remove();
    return y;
  }
  if (document.documentElement.scrollWidth > innerWidth) issues.push("viewport");
  if (getComputedStyle(grid).gridTemplateColumns.split(" ").length !== cols) issues.push("columns");
  if (new Set(items.map(el=>el.dataset.family)).size !== items.length) issues.push("duplicate");
  const tools = document.querySelector(".shop-results [role=group]");
  if (tools && (tools.scrollWidth>tools.clientWidth+1 || box(tools).height>45)) issues.push("tools");
  for (let i=0; i<items.length; i+=cols) {
    const values = {};
    for (const card of items.slice(i,i+cols)) {
      const [photo, name] = card.querySelectorAll("a");
      const img = photo.querySelector("img"), rect = box(img);
      const [,h,,y,,ph] = frames[card.dataset.sku];
      const price = card.querySelector("[data-size=regular]");
      const bar = card.querySelector("[data-open]");
      const add = bar.querySelector(":scope > button");
      const multi = [...card.querySelectorAll("[role=combobox], button[aria-pressed]")].filter(el=>el.offsetWidth);
      const size = multi[0]?.querySelector(".glide-select__label, [aria-pressed] > span") ?? card.querySelector('[class*="single"]');
      if (box(multi.at(-1) ?? size).right > box(price).left + .5) issues.push("size overlaps price");
      if (box(bar).width < box(name).width - .5 || box(bar).top < box(price).bottom - .5) issues.push("quantity bar");
      const bounds = box(card);
      const note = card.querySelector("[data-note]").dataset.note;
      if (note !== "empty") states[note]++;
      if (card.querySelector('[data-open=true]')) states.cart++;
      if (note === "out" && !add.disabled) issues.push("sold out enabled");
      if (box(add).width < 43.99 || box(add).height < 43.99) issues.push("small Add");
      // The moving plus uses a translated full-width layer inside the clipped bar.
      const icon = box(add.querySelector("svg"));
      if (icon.left < box(bar).left-.5 || icon.right > box(bar).right+.5) issues.push("plus outside bar");
      for (const el of [price, size, name, add]) {
        const r = box(el);
        if (r.x < bounds.x-.5 || r.right > bounds.right+.5 || (el !== add && el.scrollWidth>el.clientWidth+1))
          issues.push([card.dataset.sku,"overflow",el.tagName]);
      }
      const positions = {top:bounds.top,bottom:bounds.bottom,photo:box(photo).bottom,
        pack:rect.top+rect.height*(y+ph)/h,name:box(name).top,
        size:baseline(size),price:baseline(price.lastElementChild),add:box(add).top+box(add).height/2};
      for (const [key,value] of Object.entries(positions)) (values[key] ??= []).push(value);
    }
    for (const [key, track] of Object.entries(values)) {
      const delta = Math.max(...track)-Math.min(...track);
      spread[key] = Math.max(spread[key]||0,delta);
      if (delta>.5) issues.push([i,key,delta]);
    }
  }
  return {count:items.length,rows:Math.ceil(items.length/cols),spread,states,issues};
}

async function run([width,height],lang) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,
    reducedMotion:"reduce",serviceWorkers:"block"});
  const route = base+(lang==="sw"?"/sw":"")+"/shop";
  page.setDefaultTimeout(12000);
  page.on("pageerror",e=>errors.push([width,lang,e.message]));
  await page.route("**/*",r=>[base,api].includes(new URL(r.request().url()).origin)?r.continue():r.abort());
  await page.addInitScript(({lines,lang})=>{
    localStorage.setItem("jojo-usafi.locale.v1",lang);
    localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify(lines));
  },{lang,lines});
  const choices = width<600?[2,1]:width<1024?[3,2,4]:[4,3,5];
  async function record(cols,state,expected) {
    await page.waitForFunction(n => document.querySelectorAll("[data-shop-grid]:not([inert] *) > [data-family]").length===n,expected);
    await page.waitForSelector("[data-family] button[aria-busy=false]");
    await page.waitForTimeout(260);
    // Visit each row in turn. An eager decoder alone cannot exercise the
    // transition from size links to the picker and the activation of photos.
    const delta=await page.evaluate(async cols=>{
      await document.fonts.ready;
      const grid=document.querySelector("[data-shop-grid]:not([inert] *)");
      const items=[...grid.children];
      const track=()=>items.flatMap(el=>{
        const b=el.getBoundingClientRect();
        const bar=el.querySelector("[data-open]").getBoundingClientRect();
        return [b.top-grid.getBoundingClientRect().top,b.left,b.width,b.height,bar.top-b.top,bar.left-b.left,bar.width,bar.height];
      });
      const before=track();
      for(let i=0;i<items.length;i+=cols){
        const row=items.slice(i,i+cols);
        if(row.every(el=>el.querySelector("img"))) continue;
        items[i].scrollIntoView({behavior:"instant",block:"center"});
        for(let j=0;j<60&&!row.every(el=>el.querySelector("img"));j++)
          await new Promise(requestAnimationFrame);
      }
      window.scrollTo({top:0,behavior:"instant"});
      return Math.max(...track().map((n,i)=>Math.abs(n-before[i])));
    },cols);
    await page.waitForFunction(n=>document.querySelectorAll("[data-shop-grid]:not([inert] *) > [data-family] button[aria-busy=false]").length===n,expected);
    const result = await page.evaluate(measure,{cols,frames});
    result.activationDelta=delta;
    if(delta!==0) result.issues.push(["card or bar moved on activation",delta]);
    results.push({width,lang,state,cols,...result});
    if(result.issues.length) errors.push([width,lang,state,cols,...result.issues.slice(0,4)]);
    if ((lang==="sw" && [320,844,1180,1920].includes(width) && state==="default") ||
        (width===360 && lang==="en" && state==="last") || (width===1440 && lang==="en" && cols===5 && state==="density"))
      await page.screenshot({path:fileURLToPath(out(lang+"-"+width+"-"+state+".jpg")),quality:88});
  }
  try {
    await page.goto(route,{timeout:45000});
    await record(choices[0],"default",width>=1024?24:12);
    const buttons = page.locator('[data-band]:visible button');
    assert.deepEqual(await buttons.evaluateAll(nodes => nodes.map(el => Number(el.getAttribute("aria-label").match(/\d+/)[0]))),
      [...choices].sort((a,b)=>a-b));
    for (const cols of choices.slice(1)) {
      await buttons.nth(cols-choices.reduce((a,b)=>Math.min(a,b))).click();
      await record(cols,"density",cols===5?25:width>=1024?24:12);
    }
    const n = width<600?2:choices.at(-1), per = n===5?25:width>=1024?24:12;
    if (width<600) await buttons.last().click();
    await page.goto(route+"?page="+Math.ceil(48/per));
    await record(n,"last",48%per||per);
    const sold = shelf.find(p=>!p.in_stock);
    await page.goto(route+"?q="+encodeURIComponent(sold.sku));
    await record(n,"one",1);
    assert.equal(await page.locator('[data-note=out]').count(),1);
    assert.equal(await page.locator("[data-pages]").count(),0);
    console.log("checked",lang,width,errors.length);
  } catch(e) { errors.push([width,lang,e.message.slice(0,300)]); console.error(width,lang,e.message.slice(0,300)); }
  finally { await page.close(); }
}
const tasks = sizes.flatMap(s=>["en","sw"].map(lang=>[s,lang]));
async function worker() { while(tasks.length) await run(...tasks.shift()); }
try { await Promise.all([worker(),worker(),worker()]); }
finally { await browser.close(); }
const summary = {checks:results.length,rows:results.reduce((n,r)=>n+r.rows,0),
  cards:results.reduce((n,r)=>n+r.count,0),activationDelta:Math.max(...results.map(r=>r.activationDelta)),
  worst:Math.max(...results.flatMap(r=>Object.values(r.spread))),
  states:Object.fromEntries(["cart","low","out"].map(key=>[key,results.reduce((n,r)=>n+r.states[key],0)]))};
console.log(summary,errors.slice(0,8));
writeFileSync(out("measurements.json"),JSON.stringify({summary,errors,results},null,2));
assert.deepEqual(errors,[]);
assert.ok(Object.values(summary.states).every(n=>n>0));
