// Check that the two paths absent from ordinary taps are visible to the tracing code.
import { webkit } from "playwright";
import assert from "node:assert/strict";
import { trace } from "./trace-8ca5a194.mjs";
const origin = "http://127.0.0.1:3402", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const browser = await webkit.launch();
try {
  for (const panel of [true,false]) {
    const ctx = await browser.newContext({viewport:{width:panel?390:1440,height:844},hasTouch:true,isMobile:panel,serviceWorkers:"block"});
    await ctx.route("**/*", async route => {
      const req = route.request(), url = new URL(req.url());
      if (![origin,db].includes(url.origin)) return route.abort();
      if (url.pathname === "/api/events") return route.fulfill({status:204});
      if (req.resourceType() === "document") {
        const res = await route.fetch({maxRedirects:0});
        const h = res.headers();
        assert(h["content-security-policy"].includes(db));
        h["content-security-policy"] = h["content-security-policy"].replace(/upgrade-insecure-requests;?/,"");
        return route.fulfill({response:res,headers:h});
      }
      return route.continue();
    });
    await trace(ctx,"trace");
    await ctx.addInitScript(() => {
      localStorage.setItem("jojo-usafi.locale.v1","en");
      sessionStorage.setItem("jojo-usafi.locale.applied.v1","1");
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(10000);
    const events = [];
    p.on("console", m=>{if (m.text().startsWith("LT ")) events.push(JSON.parse(m.text().slice(3)).slice(1));});
    const from = panel ? "/" : "/product/multix-multipurpose-detergent-lemon-fresh-5lt";
    await p.goto(origin + from,{waitUntil:"networkidle"});
    if (panel) {
      await p.locator('[data-qa-anchor="menu"]:visible').first().tap();
      await p.waitForFunction(()=>history.state?.jojoPanel?.panel === "menu");
    }
    events.length = 0;
    await p.locator((panel?'dialog[open]':'.pdp-trail')+' a[href="/shop"]:visible').first().tap();
    await p.waitForURL(origin + "/shop");
    console.log(JSON.stringify({panel,events}));
    assert(events.some(e=>panel? e[0]==="deferPanelNavigation" && e[1] : e[0]==="ShopReturnLink"));
    await p.goBack({waitUntil:"commit"});
    await p.waitForURL(origin + from);
    await p.waitForFunction(()=>!history.state?.jojoPanel&&!document.querySelector("dialog[open]"));
    console.log("Back OK",from);
    await ctx.close();
  }
} finally {await browser.close();}
