// Positive control. Delay only same-origin flight requests to a tapped destination.
// Synthetic timeouts are not counted as field failures.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { trace } from "./trace-8ca5a194.mjs";

const base = "http://127.0.0.1:3402", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,db);
assert((await fetch(base,{method:"HEAD",redirect:"error"})).headers.get("content-security-policy")?.includes(db));
const browser = await webkit.launch();
async function control(tile, action) {
  const ctx = await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:"block"});
  const path = tile ? "/shop" : "/checkout";
  const report = {path,action,events:[]};
  let armed = false, t = 0, release;
  const gate = new Promise(resolve => {release = resolve;});
  const log = (...fields) => report.events.push([Date.now()-t,...fields]);
  try {
    await ctx.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      if (![base,db].includes(url.origin)) return route.abort();
      if (url.pathname === "/api/events") return route.fulfill({status:204});
      if (armed && url.pathname === path && (req.headers().rsc || url.searchParams.has("_rsc"))) {
        const isPrefetch = !!req.headers()["next-router-prefetch"];
        log("flight",isPrefetch);
        if (action === "abort") return route.abort("connectionreset");
        await gate;
        log("released",isPrefetch);
      }
      if (req.resourceType() === "document") {
        const res = await route.fetch({maxRedirects:0});
        const h = res.headers();
        h["content-security-policy"] = h["content-security-policy"].replace(/upgrade-insecure-requests;?/,"");
        return route.fulfill({response:res,headers:h});
      }
      return route.continue();
    });
    await trace(ctx,"trace");
    await ctx.addInitScript(() => {
      localStorage.setItem("jojo-usafi.locale.v1","en");
      sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
      localStorage.setItem("jojo-usafi.cart.v1",JSON.stringify([{sku:"EP01-A02",quantity:1}]));
      const push = history.pushState;
      const replace = history.replaceState;
      history.replaceState = function(...args) {
        window.lt("replace",args[2]);
        return replace.apply(this,args);
      };
      history.pushState = function(...args) {
        window.lt("push",args[2]);
        return push.apply(this,args);
      };
      window.addEventListener("click",e=>window.lt("click-end",e.defaultPrevented));
    });
    const page = await ctx.newPage();
    page.on("console",m=>{if (armed && m.text().startsWith("LT ")) log(...JSON.parse(m.text().slice(3)).slice(1));});
    const depth = () => page.evaluate(()=>history.length);
    page.on("request",r=>{if (armed && r.isNavigationRequest()) log("document",new URL(r.url()).pathname);});
    page.on("pageerror",e=>log("pageerror",e.name));
    page.on("framenavigated",f=>{if(armed && f===page.mainFrame()) log("url",new URL(f.url()).pathname);});
    await page.goto(base+(tile?"/":"/cart"),{waitUntil:"networkidle"});
    const link = page.locator(tile ? "[data-category-tile]" : '[data-checkout-bar] a, main a[href$="/checkout"]').filter({visible:true}).first();
    await page.waitForTimeout(5000);
    const before = await depth();
    armed = true;
    t = Date.now();
    await link.scrollIntoViewIfNeeded();
    await link.tap();
    if (action === "delay") {
      await page.waitForTimeout(20500);
      log("at-limit",new URL(page.url()).pathname,await page.locator(".workspace-loader-recovery button:visible").count());
    }
    release();
    await page.waitForURL(u=>u.pathname===path,{timeout:15000,waitUntil:"commit"});
    await page.waitForTimeout(900);
    report.arrived = new URL(page.url()).pathname === path;
    assert(report.events.some(e=>e[1]==="flight"));
    report.steps = (await depth()) - before;
    assert(report.arrived);
    assert.equal(report.steps,1);
    assert.equal(report.events.filter(e=>e[1]==="push" || e[1]==="document").length,1);
  } finally {
    release();
    console.log(JSON.stringify(report));
    await ctx.close();
  }
}
try {
  for (const action of ["delay","abort"]) await Promise.all([control(true,action),control(false,action)]);
} finally { await browser.close(); }
