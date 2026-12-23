import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { origin, localOnly } from "./loopback.mjs";

const output = fileURLToPath(new URL(".",import.meta.url));
const height = async el => (await el.boundingBox()).height;

async function exercise(p, density, reduced) {
  const card = p.locator("#" + density + " article").first();
  const pill = card.locator("[data-open]");
  const plus = pill.locator(":scope > button");
  const minus = pill.locator("div button");
  const count = pill.locator("span[aria-hidden=true]");
  const combo = card.locator("[role=combobox]:visible");
  const chip = card.locator("button[aria-pressed=false]:visible");
  await card.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  await p.waitForTimeout(200);
  const h = await height(card);
  const original = await card.getAttribute("data-sku");
  const focused = btn => btn.evaluate(el => document.activeElement === el);
  const same = await plus.elementHandle();
  assert.equal(await pill.getAttribute("data-open"), "false");
  const closed = await plus.getAttribute("aria-label");
  assert.ok(closed.includes("Multix"));
  await plus.press("Enter");
  assert.ok(await focused(minus));
  const remove = await minus.getAttribute("aria-label");
  assert.ok(remove.includes("Multix"));
  assert.match(await card.getByRole("status").innerText(), /1/);
  if (reduced) assert.equal(await pill.evaluate(n => n.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().duration>1).length),0);
  await minus.press("Space");
  assert.ok(await focused(plus));
  await p.waitForTimeout(350);
  const {x,y,width,height:hit} = await pill.boundingBox();
  for (let i=1; i<=5; i++) await p.touchscreen.tap(x+width/2,y+hit/2);
  assert.equal(await count.innerText(),"5");
  assert.notEqual(await minus.getAttribute("aria-label"),remove);
  assert.match(await card.getByRole("status").innerText(),/5/);
  assert.match(await pill.locator(".sr-only").innerText(),/5/);
  assert.equal(await height(card), h);
  assert.ok(await same.evaluate(el=>el.isConnected));
  for (const reverse of [false,true]) {
    if (await combo.count()) {
      await combo.press("Enter");
      await p.getByRole("listbox").waitFor();
      if (!reverse) {
        await combo.press("Escape");
        assert.ok(await focused(combo));
        await p.getByRole("listbox").waitFor({state:"hidden"});
        await p.waitForTimeout(250);
        await combo.press("Enter");
      }
      await combo.press(reverse ? "Home" : "End");
      if ((await combo.getAttribute("aria-activedescendant"))?.endsWith(reverse ? "-0" : "-1")) {
        await combo.press("Enter");
      } else throw Error("Missing active option");
      await p.waitForTimeout(260);
    } else {
      await chip.press("Space");
    }
    assert.equal(await height(card), h);
    assert.equal(await card.getAttribute("data-sku") === original,reverse);
    assert.equal(await pill.getAttribute("data-open"),String(reverse));
  }
  assert.equal(await count.innerText(),"5");
  for (let i=0; i<5; i++) await p.touchscreen.tap(x+22,y+hit/2);
  assert.equal(await pill.getAttribute("data-open"),"false");
  assert.equal(await height(card),h);
  assert.equal(await plus.getAttribute("aria-label"),closed);
  console.log("PASS",density,h,closed,remove);
}

async function film(p) {
  const card = p.locator("#regular article").first();
  const pill = card.locator("[data-open]");
  await card.evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  await p.waitForTimeout(400);
  const clip = await card.boundingBox();
  const cell = {width:Math.floor(clip.width),height:Math.floor(clip.height)};
  const tiles = [];
  const times = [0,75,150,225,300];
  for (const open of [true,false]) {
    const transitions = await pill.evaluate(async (el,open)=>{
      el.querySelector(open ? ":scope > button" : "div button").click();
      await Promise.resolve();
      void el.offsetWidth;
      window.steps = el.getAnimations({subtree:true});
      return window.steps.map(a=>{
        a.pause();
        a.currentTime=0;
        const {duration,delay,easing}=a.effect.getTiming();
        return [a.transitionProperty,duration,delay,easing];
      });
    },open);
    console.log("motion",open,JSON.stringify(transitions));
    assert.ok(transitions.some(([prop,d])=>prop==="transform" && d===300));
    assert.ok(transitions.some(([prop,,t])=>prop==="opacity" && t===(open?100:0)));
    const positions=[];
    for (const [i,time] of times.entries()) {
      const pos = await pill.evaluate((el,time)=>{
        for (const a of window.steps) a.currentTime=time;
        const rect = el.getBoundingClientRect();
        const icon = el.lastElementChild.querySelector("svg").getBoundingClientRect();
        return [icon.x+icon.width/2-rect.x,rect.width,Number(getComputedStyle(el.querySelector("div button svg")).opacity)];
      },time);
      positions.push(pos);
      assert.equal(await height(card),clip.height);
      const input = await p.screenshot({clip:{...clip,...cell}});
      tiles.push({input,left:i*cell.width,top:(open?0:1)*cell.height});
    }
    console.log(positions);
    const [start,w,opacity] = positions[0];
    assert.ok(Math.abs(start - (open?w/2:w-22)) < .51);
    assert.ok(Math.abs(positions.at(-1)[0] - (open?w-22:w/2)) < .51);
    assert.equal(opacity,open?0:1);
    if(open) assert.equal(positions[1][2],0);
    await pill.evaluate(()=>window.steps.forEach(a=>a.finish()));
  }
  await sharp({create:{width:cell.width*times.length,height:cell.height*2,channels:3,background:"white"}})
    .composite(tiles).png().toFile(output+"motion-390.png");
}

for (const engine of [chromium,webkit]) {
  if (process.argv[2] && engine.name() !== process.argv[2]) continue;
  const browser = await engine.launch();
  try {
    for (const lang of ["en","sw"]) {
      const p = await browser.newPage({viewport:{width:390,height:850},hasTouch:true,serviceWorkers:"block"});
      p.setDefaultTimeout(10000);
      await localOnly(p,engine);
      await p.goto(origin+"/dev/family-card?lang="+lang,{waitUntil:"domcontentloaded",timeout:60000});
      // Busy buttons now accept queued taps. Sample the actual transition after attachment.
      await p.locator("#regular article [data-open] > button:enabled[aria-busy=false]").first().waitFor({timeout:30000});
      await p.addStyleTag({content:"nextjs-portal {display:none!important}"});
      await p.evaluate(()=>document.fonts.ready);
      console.log(engine.name(),lang);
      if (engine===chromium && lang==="en") await film(p);
      await exercise(p,"regular",false);
      await exercise(p,"compact",false);
      await p.emulateMedia({reducedMotion:"reduce"});
      await exercise(p,"list",true);
      await p.close();
    }
  } finally { await browser.close(); }
}
