// Scroll away from the first row before hydration and tap a still-busy bar.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3404", db = "http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const lang of ["en", "sw"]) {
      const page = await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true,serviceWorkers:"block"});
      const errors = [];
      page.on("pageerror", e => errors.push(e.message));
      let release;
      const gate = new Promise(resolve => { release=resolve; });
      try {
        await page.route("**/*", async route => {
          const req = route.request();
          if (![origin,db].includes(new URL(req.url()).origin)) return route.abort();
          if (req.resourceType()==="script") await gate;
          if (engine===webkit && req.resourceType()==="document") {
            const response=await route.fetch({maxRedirects:0});
            const headers=response.headers();
            headers["content-security-policy"]=headers["content-security-policy"].replace(/upgrade-insecure-requests;?/g,"");
            return route.fulfill({response,headers});
          }
          return route.continue();
        });
        await page.addInitScript(l=>localStorage.setItem("jojo-usafi.locale.v1",l),lang);
        await page.goto(origin+(lang==="sw"?"/sw":"")+"/shop",{waitUntil:"commit"});
        const cards=page.locator("[data-shop-grid] > [data-family]");
        await cards.nth(11).waitFor({state:"attached"});
        const card=cards.filter({has:page.locator("[data-pending-add]:enabled")}).last();
        const sku=await card.getAttribute("data-sku");
        const target=cards.locator("button[data-pending-add='"+sku+"']");
        const node=await target.elementHandle();
        // WebKit may defer document.fonts.ready until held scripts run.
        // Use the live element for both taps, checking its box immediately.
        assert.ok((await node.boundingBox()).y>640);
        await node.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        await node.tap();
        await node.tap();
        assert.equal(await node.evaluate(el=>window.jojoPendingAdds.get(el)),2);
        release();
        await page.waitForFunction(s=>JSON.parse(localStorage.getItem("jojo-usafi.cart.v1")||"[]").find(l=>l.sku===s)?.quantity===2,sku);
        assert.ok(await node.evaluate(el=>el.isConnected && el.getAttribute("aria-busy")==="false"));
        assert.deepEqual(errors,[]);
        console.log("PASS",engine.name(),lang,"two early taps on the same lower bar",sku);
      } finally { release(); await page.close(); }
    }
  } finally { await browser.close(); }
}
