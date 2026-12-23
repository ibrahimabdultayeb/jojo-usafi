import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "playwright";

const origin = "http://127.0.0.1:3402", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const seeds = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");
const phase = process.argv[2] ?? "matrix";
assert.ok(["main", "combined", "retry", "matrix"].includes(phase));
const compare = phase === "main" || phase === "combined";
const filename = !compare && fs.readdirSync(".next/static/chunks").find(file => file.endsWith(".js") && fs.readFileSync(".next/static/chunks/" + file, "utf8").includes("cart-drawer-items min-h-0"));
if (!compare) assert.ok(filename);
const output = phase + (process.argv.includes("--repeat") ? "-repeat" : "") + "-drawer-opens.json";
const results = [];
const browser = await chromium.launch();
try {
  const rounds = compare ? [0, 1, 2] : [0];
  const panels = compare ? ["cart"] : phase === "retry" ? ["retry"] : ["menu","cart","retry"];
  for (const round of rounds) for (const lang of ["en", "sw"]) for (const lines of compare ? [20] : [0,20]) for (const id of panels) {
    const page = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true,deviceScaleFactor:2, serviceWorkers:"block"});
    let resume;
    const hold = new Promise(resolve => { resume = resolve; });
    let rejectChunk = id === "retry";
    try {
      await page.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (![origin,db].includes(url.origin)) return route.abort();
        if (rejectChunk && url.pathname.endsWith("/"+filename)) {
          await hold;
          return route.abort("failed");
        }
        return route.continue();
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline:false,latency:150,downloadThroughput:200000,uploadThroughput:94000 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate:4 });
      await page.addInitScript(({lang, seed})=>{
        localStorage.setItem("jojo-usafi.locale.v1",lang);
        localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify(seed.map(sku=>({sku,quantity:1}))));
      },{lang,seed:seeds.slice(0,lines)});
      await page.goto(origin+(lang==="sw"?"/sw":"")+"/shop");
      await page.waitForSelector("[data-shop-grid]:not([inert] *) > [data-family] button[aria-busy=false]:enabled");
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(700);
      const trigger=page.locator('[data-qa-anchor="'+(id==="menu"?"menu":"cart")+'"]:visible').first();
      const box=await trigger.boundingBox();
      assert.ok(box);
      await page.evaluate(()=>{
        document.addEventListener("pointerdown",()=>{
          const start=performance.now();
          const data={shellMs:null,openedAt:null,done:false,ticks:[],transition:[]};
          window.openSample=data;
          const observer=new MutationObserver(()=>{
            if(document.querySelector("dialog[open]")) {
              data.openedAt=performance.now();
              data.shellMs=data.openedAt-start;
              observer.disconnect();
            }
          });
          observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
          function tick(t) {
            if(data.openedAt!==null && t>=data.openedAt) {
              data.ticks.push(t);
              if(document.querySelector("dialog[data-entered] .slide-over-panel:not([data-settled])")) data.transition.push(t);
              if(t-data.openedAt>=800) {data.done=true;return;}
            }
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        },{once:true,capture:true});
      });
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      const dialog=page.locator("dialog[open]");
      await dialog.waitFor();
      assert.equal(await page.evaluate(()=>document.documentElement.style.overflowY),"hidden");
      if (id==="retry") {
        await dialog.locator("[data-loading-cart]").waitFor();
        resume();
        const error=dialog.getByRole("alert");
        await error.waitFor();
        assert.match(await error.locator("a").getAttribute("href"),/\/cart$/);
        rejectChunk=false;
        await error.getByRole("button").click();
      }
      await dialog.locator(".slide-over-panel[data-settled]").waitFor();
      if(id!=="menu") {
        await dialog.locator(lines?".cart-drawer-items li":'a[href$="/shop"]').first().waitFor();
        assert.equal(await dialog.locator(".cart-drawer-items li").count(),lines);
      }
      await page.waitForFunction(()=>window.openSample?.done);
      const {shellMs,openedAt,ticks,transition}=await page.evaluate(()=>window.openSample);
      assert.ok(shellMs>=0 && ticks.length);
      const gaps=ticks.map((time,i)=>time-(i?ticks[i-1]:openedAt));
      const fps=1000*ticks.length/(ticks.at(-1)-openedAt);
      const transitionFps=transition.length>1?+(1000*(transition.length-1)/(transition.at(-1)-transition[0])).toFixed(1):null;
      const result={round,lang,lines,id,shellMs:Math.round(shellMs),fps:+fps.toFixed(1),transitionFps,longestFrameMs:+Math.max(...gaps).toFixed(1)};
      console.log(result);
      results.push(result);
      await page.goBack({waitUntil:"commit"});
      await dialog.waitFor({state:"detached"});
      assert.notEqual(await page.evaluate(()=>document.documentElement.style.overflowY),"hidden");
    } finally {resume();await page.close();}
  }
} finally {await browser.close();fs.writeFileSync(new URL(output,import.meta.url),JSON.stringify(results,null,2)+"\n");}
