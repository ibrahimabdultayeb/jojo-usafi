// From REDESIGN-JOURNEY/tools/probe-webkit-links.mjs, repeat mode.
// Run at the repository root with local production servers on the ports below.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import { appendFileSync, writeFileSync } from "node:fs";
import { Worker } from "node:worker_threads";
import { availableParallelism } from "node:os";

const db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const ports = { old: 34102, pre: 34103, main: 3402, long: 34104 };
const [name, keys = "old,pre,main", rounds = "9", mode = "tap", engine = "webkit"] = process.argv.slice(2);
assert.match(name, /^[a-z0-9-]+$/);
const builds = keys.split(",");
const file = "tmp/lt/" + name + ".jsonl";
writeFileSync(file, "", {flag: "wx"});
for (const build of builds) {
  assert(Object.hasOwn(ports, build));
  const check = await fetch("http://127.0.0.1:" + ports[build] + "/", {method:"HEAD", redirect:"error"});
  assert(check.ok && check.headers.get("content-security-policy")?.includes(db), "Expected local app: " + build);
}

function observe() {
  const log = (...fields) => console.log("LT " + JSON.stringify([Date.now(), ...fields]));
  for (const type of ["pointerenter","pointerdown","touchstart","pointerup","pointercancel","touchcancel","touchend","mousedown","mouseup","click"]) {
    for (const capture of [true,false]) window.addEventListener(type, e => {
      const a = e.target.closest?.("a");
      if (type === "pointerenter" && e.target !== a) return;
      log(type, capture ? "capture" : "bubble", e.target.tagName, a?.getAttribute("href"), e.defaultPrevented, e.isTrusted, e.button, e.which, e.detail);
      if (capture && type === "click") setTimeout(() => log("settled", e.defaultPrevented, a?.isConnected,
        !!a && [...document.links].includes(a), !!document.querySelector(".workspace-loader-overlay")), 0);
    }, capture);
  }
  for (const action of ["preventDefault","stopPropagation","stopImmediatePropagation"]) {
    const native = Event.prototype[action];
    Event.prototype[action] = function(...args) {
      const result = native.apply(this,args);
      if (/^(click|touch|pointer|mouse)/.test(this.type)) {
        log(action, this.type, this.defaultPrevented, String(new Error().stack).replace(/https?:\/\/[^/]+/g,"").split("\n").slice(1,6));
      }
      return result;
    };
  }
  for (const method of ["pushState","replaceState","back"]) {
    const native = history[method];
    history[method] = function(...args) {
      log(method,String(args[2] ?? ""));
      return native.apply(this,args);
    };
  }
  for (const type of ["beforeunload","pagehide","popstate"]) window.addEventListener(type, () => log(type));
}

const browser = await (engine === "chromium" ? chromium : webkit).launch();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const origin = key => "http://127.0.0.1:" + ports[key];
async function session(key) {
  const base = origin(key);
  const ctx = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:"block"});
  await ctx.route("**/*", async route => {
    const req = route.request(), u = new URL(req.url());
    if (u.pathname === "/api/events") return route.fulfill({status:204,body:""});
    if (![base,db].includes(u.origin) && u.protocol !== "data:") return route.abort();
    if (req.resourceType() === "document" && engine !== "chromium") {
      const res = await route.fetch({maxRedirects:0});
      const h = res.headers();
      for (const k of Object.keys(h)) if (k.toLowerCase() === "content-security-policy") h[k] = h[k].replace(/;?\s*upgrade-insecure-requests/,"");
      return route.fulfill({response:res,headers:h});
    }
    return route.continue();
  });
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem("p")) return;
    sessionStorage.setItem("p","1");
    localStorage.setItem("jojo-usafi.locale.v1","en");
    sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
    localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A02",quantity:1}]));
  });
  await ctx.addInitScript(observe);
  if (mode === "trace" || mode === "cold") {
    const { trace } = await import("./trace-8ca5a194.mjs");
    await trace(ctx,mode);
  }
  const p = await ctx.newPage();
  let events = [];
  const log = (...a) => events.push([Date.now(),...a]);
  p.on("console", m => {
    if (m.text().startsWith("LT ")) events.push(JSON.parse(m.text().slice(3)));
    else if (["error","warning"].includes(m.type())) log(m.type(),m.text().slice(0,160));
  });
  p.on("pageerror", e => log("pageerror",e.message.slice(0,160)));
  p.on("framenavigated", f => { if (f === p.mainFrame()) log("url",f.url().replace(base,"")); });
  const requests = new Map();
  let serial = 0;
  p.on("request", r => {
    if (!r.isNavigationRequest() && !r.headers().rsc && !r.url().includes("_rsc=")) return;
    requests.set(r,++serial);
    log("request",serial,r.url().replace(base,"").split("_rsc=")[0],r.headers()["next-router-prefetch"] || r.resourceType());
  });
  p.on("response", r => { if(requests.has(r.request())) log("response",requests.get(r.request()),r.status()); });
  for (const type of ["requestfailed","requestfinished"]) p.on(type,r=>{
    if (requests.has(r)) log(type,requests.get(r),r.failure()?.errorText);
    requests.delete(r);
  });
  return async function attempt(i, lane, load, idle) {
    const tile = (i + lane) % 2 === 0;
    const selector = tile ? (key === "old" ? "a.need-card" : "[data-category-tile]") : '[data-checkout-bar] a, main a[href$="/checkout"]';
    const rec = {key,lane,i,load,idle,kind:tile?"tile":"checkout",mode};
    events = [];
    try {
      await p.goto(base + (tile?"/":"/cart"),{waitUntil:"networkidle"});
      await p.waitForTimeout(idle);
      const link = p.locator(selector).filter({visible:true}).first();
      await link.scrollIntoViewIfNeeded({timeout:8000});
      rec.href = await link.getAttribute("href");
      const target = new URL(rec.href,base);
      assert.equal(target.pathname,tile?"/shop":"/checkout");
      rec.start = Date.now();
      try {
        if (mode === "enter") { await link.focus(); await p.keyboard.press("Enter"); }
        else if (mode === "raw") { const box=await link.boundingBox(); await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2); }
        else await link.tap({timeout:30000});
      } catch(e) {rec.actionError=e.message.split("\n")[0];}
      rec.actionMs = Date.now()-rec.start;
      const until = Date.now()+20000;
      while (new URL(p.url()).pathname !== target.pathname && Date.now()<until) await p.waitForTimeout(250);
      rec.ms = Date.now()-rec.start;
      rec.ok = new URL(p.url()).pathname === target.pathname;
      rec.pending = [...requests.values()];
      rec.events = [...events];
      if (!rec.ok) {
        rec.state = await link.evaluate(a=>({connected:a.isConnected,links:document.links.length,overlay:!!document.querySelector(".workspace-loader-overlay"),
          react:typeof a[Object.keys(a).find(k=>k.startsWith("__reactProps"))]?.onClick}),null,{timeout:1200}).catch(()=>null);
        events = [];
        await link.focus({timeout:2000}).then(()=>p.keyboard.press("Enter")).catch(()=>{});
        await p.waitForTimeout(1200);
        rec.enter = new URL(p.url()).pathname===target.pathname;
        rec.afterEnter = events;
      }
    } catch(e) {rec.invalid=e.message.split("\n")[0];}
    appendFileSync(file,JSON.stringify(rec)+"\n");
    if (!rec.ok) console.log("miss",key,lane,i,rec.kind,rec.invalid || rec.ms);
  };
}
const workers = [];
try {
  const lanes = Number(process.env.LT_LANES || 2);
  const tests = await Promise.all(Array.from({length:lanes},async(_,lane) =>
    Promise.all(builds.map(async key=>({lane,run:await session(key)})))));
  for (let round=0;round<Number(rounds);round++) {
    const count = round%2 ? Math.min(10,Math.ceil(availableParallelism()/2)) : 0;
    for(let i=0;i<count;i++) workers.push(new Worker("while (true) { Math.sqrt(Math.random()); }",{eval:true}));
    const idle = mode==="early" ? [300,600,1000] : [3000,4500,6000];
    console.log("round",round,"workers",count,new Date().toISOString());
    await Promise.all(tests.flat().map(async({lane,run},offset)=>{
      await delay(((offset+round)%tests.flat().length)*95);
      for(let j=0;j<6;j++) await run(round*6+j,lane,count,idle[(j+round)%3]);
    }));
    await Promise.all(workers.splice(0).map(w=>w.terminate()));
  }
} finally {
  await Promise.all(workers.splice(0).map(w=>w.terminate()));
  await browser.close();
}
