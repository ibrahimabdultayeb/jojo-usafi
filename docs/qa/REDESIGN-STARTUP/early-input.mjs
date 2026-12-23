import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";

const origin = "http://127.0.0.1:3402";
const db = "http://127.0.0.1:54321";
const key = "jojo-usafi.cart.v1";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, db);
const seeds = "EP20-A09 EP01-B02 EP01-B06 EP01-C02 EP04-D02 EP05-A02 EP05-B02 EP10-A02 EP10-A05 EP10-B02 EP10-B05 EP10-C02 EP10-C05 EP10-D02 EP10-D05 EP16-A02 EP01-C06 EP01-D02 EP01-D06 EP02-A02".split(" ");

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch();
  try {
    for (const lang of ["en","sw"]) for (const lines of [0,20]) for (const name of ["shop","product","home"]) {
      const context = await browser.newContext({ viewport:{width:360,height:640},isMobile:true,hasTouch:true,serviceWorkers:"block" });
      let release;
      const gate = new Promise(resolve => { release = resolve; });
      try {
        const p = await context.newPage();
        const errors = [];
        p.on("pageerror", e => errors.push(e.message));
        await p.route("**/*",async route=>{
          const req=route.request();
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
        await p.addInitScript(({lang,key,seed})=>{
          localStorage.setItem(key, JSON.stringify(seed.map(sku=>({sku,quantity:1}))));
          localStorage.setItem("jojo-usafi.locale.v1",lang);
        },{lang,key,seed:seeds.slice(0,lines)});
        const pathname = {shop:"/shop",product:"/product/ozone-liquid-laundry-detergent-white-breeze-1500ml",home:lang==="sw"?"":"/"}[name];
        await p.goto(origin+(lang==="sw"?"/sw":"")+pathname,{waitUntil:"commit"});
        const scope={shop:"[data-shop-grid]:not([inert] *) > [data-family]",product:".pdp-add-row",home:".showroom-shelf-card"}[name];
        const button=p.locator(scope+" [data-pending-add]").first();
        await button.waitFor({state:"attached"});
        const sku=await button.getAttribute("data-pending-add");
        await button.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        // A streamed shelf can still move while its fonts and images arrive.
        // Hit-test each physical tap against the button, with all external scripts held.
        for(let i=0;i<2;i++) await button.tap({ timeout: 12000 });
        assert.equal(await button.evaluate(el=>window.jojoPendingAdds.get(el)),2);
        const expected=(lines && seeds.includes(sku)?1:0)+2;
        release();
        await p.waitForFunction(({key,sku,expected})=>JSON.parse(localStorage.getItem(key)).find(l=>l.sku===sku)?.quantity===expected,{key,sku,expected});
        await p.waitForLoadState("load");
        assert.equal(await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).reduce((sum,l)=>sum+l.quantity,0),key),lines+2);
        assert.deepEqual(errors,[]);
        console.log("PASS",engine.name(),lang,lines,name,sku);
      } finally { release(); await context.close(); }
    }
  } finally { await browser.close(); }
}
