// Local-only. Run with the dev server on 3402. Capture real CSS transitions
// at fixed times, then join the browser screenshots in tmp/card-frames.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import sharp from "sharp";

const url = "http://127.0.0.1:3402/dev/family-card";
const folder = "tmp/card-frames";
await mkdir(folder, {recursive:true});
const browser = await chromium.launch();
const densities = ["compact","regular","list"];
const errors = [];
const headers = ["Before","Open 75 ms","Open 170 ms","Open 300 ms","Close 50 ms","Close 300 ms"];
const add = "button[aria-busy]";

function measure(card) {
  const pill = card.querySelector("[data-open]");
  const {left,top,right,bottom} = pill.parentElement.getBoundingClientRect();
  // Even the transparent corners of the reserved strip must shield the link.
  for (const x of [left+1,right-1,(left+right)/2]) {
    for (const y of [top+1,bottom-1,(top+bottom)/2]) {
      if (document.elementFromPoint(x,y)?.closest("a")) throw Error("Tap reaches photo");
    }
  }
  const targets = [card, ...card.querySelectorAll("a, strong, [data-size], [role=group], [aria-busy]")];
  return {
    geometry: targets.map(e => {
      const b = e.getBoundingClientRect();
      return [b.x,b.y,b.width,b.height];
    }),
    plus: [right-22,top+22],
    width: pill.getBoundingClientRect().width,
    right: pill.getBoundingClientRect().right,
    opacity: Number(getComputedStyle(pill.firstElementChild).opacity),
    count: pill.dataset.open === "true" ? Number(pill.querySelector("span [aria-hidden]").textContent) : 0,
    tag: getComputedStyle(card.querySelector("[data-note]")).visibility,
  };
}

// Trigger a real cart change. Pause as soon as React has committed it so
// screenshot latency does not influence the sampled times.
async function toggle(pill, opening) {
  const button = pill.querySelector(opening ? "button[aria-busy]" : "div button");
  await new Promise(resolve => {
    const observer = new MutationObserver(() => { observer.disconnect(); resolve(); });
    observer.observe(pill,{attributes:true,attributeFilter:["data-open"]});
    button.click();
  });
  const animations = pill.getAnimations({subtree:true});
  const width = animations.find(a=>a.transitionProperty==="width");
  const opacity = animations.find(a=>a.transitionProperty==="opacity");
  if (!width || !opacity) throw Error("Missing transition " + pill.outerHTML.slice(0,120));
  for (const a of pill.closest("article").getAnimations({subtree:true})) {
    if (["width","opacity","visibility"].includes(a.transitionProperty)) a.pause();
  }
  return [width.effect.getTiming().duration,width.effect.getTiming().easing,opacity.effect.getTiming().delay];
}

async function capture(page,density) {
  const low = page.url().includes("stock=1");
  const card = page.locator('[data-grid="'+density+'"] article'+(low ? ':has([data-note="low"])' : '')).first();
  await card.evaluate(async c => {
    c.scrollIntoView({block:"center",behavior:"instant"});
    await c.querySelector("img").decode();
    await Promise.all(c.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})));
  });
  const pill = await card.locator("[data-open]").elementHandle();
  const initial = await card.evaluate(measure);
  assert.equal(initial.count,0);
  assert.equal(initial.width,44);
  const [x,y,w,h] = initial.geometry[0];
  const clip = {x:Math.floor(x)-4,y:Math.floor(y)-4,width:Math.ceil(w)+8,height:Math.ceil(h)+8};
  const images = [];
  const check = async () => {
    const state = await card.evaluate(measure);
    assert.deepEqual(state.geometry,initial.geometry);
    assert.equal(state.right,initial.right);
    assert.ok(await pill.evaluate(el=>el.isConnected));
    assert.equal(await page.locator(".shop-float, [role=dialog]").count(),0);
    return state;
  };
  const shot = async () => images.push(await page.screenshot({clip}));
  await shot();
  for (const opening of [true,false]) {
    const timing = await pill.evaluate(toggle,opening);
    assert.deepEqual(timing,[300,"cubic-bezier(0.34, 1.45, 0.64, 1)",opening?100:0]);
    const widths = [];
    for (const ms of opening ? [75,170,300] : [50,300]) {
      await pill.evaluate(async (el,t)=>{
        for (const a of el.closest("article").getAnimations({subtree:true})) {
          if (!["width","opacity","visibility"].includes(a.transitionProperty)) continue;
          if (t===300) a.finish();
          else a.currentTime=t;
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      },ms);
      const state = await check();
      assert.equal(state.count,opening?1:0);
      widths.push(state.width);
      if (low && density==="compact") assert.equal(state.tag,!opening && ms===300 ? "visible" : "hidden");
      if (!opening && ms===50) assert.equal(state.opacity,0);
      if (ms===75) assert.equal(state.opacity,0);
      if (ms===170) assert.ok(state.opacity>0 && state.opacity<1);
      if (ms===300) assert.equal(state.opacity,opening?1:0);
      await shot();
    }
    if (opening) {
      assert.ok(widths[0]>44 && widths[0]<widths[2] && widths[1]>widths[2]);
      assert.equal(await page.locator("[data-grid] [data-open=true]").count(),3);
    } else assert.equal(widths.at(-1),44);
  }

  // Repeated taps on the same physical point while the pill is expanding.
  const tap = page.viewportSize().width < 1000 ? page.touchscreen : null;
  for (let i=1;i<=3;i++) {
    if (tap) await tap.tap(...initial.plus);
    else await page.mouse.click(...initial.plus);
    assert.equal((await check()).count,i);
  }
  const minus = card.locator("[data-open] div button");
  for (let i=2;i>=0;i--) {
    await minus.press("Space");
    assert.equal((await check()).count,i);
  }
  await pill.evaluate(async el=>Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))));
  await check();
  return {images,...clip};
}

async function saveSheet(rows,size,lang) {
  const cell = Math.max(...rows.map(row=>row.width))+8;
  const width = cell*headers.length;
  const layers = [];
  const label = (s,x,y,font=14) => '<text font-size="'+font+'" x="'+x+'" y="'+y+'">'+s+'</text>';
  let title = label(size+" px   /   "+lang.toUpperCase()+"      Quantity control",16,29,19);
  headers.forEach((s,i)=>{title+=label(s,i*cell+cell/2-36,57)});
  let y=65;
  rows.forEach(({images,width:w,height:h},i)=>{
    title+=label(densities[i].toUpperCase(),16,y+16,12);
    y+=22;
    images.forEach((input,j)=>layers.push({input,left:Math.floor(j*cell+(cell-w)/2),top:y}));
    y+=h+10;
  });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+y+'"><g fill="#0a1b3d" font-family="Arial" font-weight="bold">'+title+'</g></svg>';
  await sharp({create:{width,height:y,channels:3,background:"#f3f6fa"}})
    .composite([{input:Buffer.from(svg)},...layers]).png({palette:true,colours:256})
    .toFile(folder+"/stepper-"+size+"-"+lang+".png");
}

try {
  for (const lang of ["sw","en"]) {
    for (const width of [360,390,820,1440]) {
      const page = await browser.newPage({viewport:{width,height:850},hasTouch:width<1000,isMobile:width<1000});
      page.on("pageerror",e=>errors.push(e.message));
      await page.addInitScript(()=>{
        window.bounces=[];
        document.addEventListener("transitionrun",e=>{
          if (e.target.matches("[data-open]") && e.propertyName==="width") {
            window.bounces.push(e.target.closest("[data-density]").dataset.density);
          }
        });
      });
      await page.goto(url+"?lang="+lang+(lang==="sw"?"&stock=1":""));
      await page.waitForSelector("[data-grid] [aria-pressed]");
      await page.addStyleTag({content:"nextjs-portal{display:none!important}"});
      await page.evaluate(()=>document.fonts.ready);
      const rows=[];
      for (const density of densities) {
        await page.evaluate(()=>{window.bounces=[]});
        rows.push(await capture(page,density));
        assert.deepEqual(await page.evaluate(()=>[...new Set(window.bounces)]),[density]);
      }
      await saveSheet(rows,width,lang);

      const sku = await page.locator("[data-grid] article").first().getAttribute("data-sku");
      await page.evaluate(sku=>localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku,quantity:98}])),sku);
      await page.reload();
      await page.waitForSelector("[data-grid] [aria-pressed]");
      await page.evaluate(()=>document.fonts.ready);
      const first = page.locator("[data-grid=compact] article").first();
      await first.locator(add).click();
      assert.equal(await page.locator("[data-grid] [data-open=true] [aria-busy]:disabled").count(),3);
      assert.deepEqual(await page.locator("[data-grid] [data-open=true] span [aria-hidden]").allTextContents(),["99","99","99"]);
      assert.deepEqual(await page.evaluate(()=>window.bounces),[]);
      console.log(lang,width,"passed",rows.map(r=>r.width-8));
      await page.close();
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser.close();
}
