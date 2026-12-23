import assert from "node:assert/strict";
import { chromium } from "playwright";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";

const base="http://127.0.0.1:3404", api="http://127.0.0.1:54321";
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,api);
const response=await fetch(api+"/rest/v1/product_shelf?select=family_id,sku",{
  headers:{apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY},redirect:"error",
});
assert.equal(response.status,200);
const shelf=await response.json();
const summary=[];
const pages=[390,820,1023,1024,1180,1440].map(width=>[width,"/shop",width<1024?12:24]);
pages.push([390,"/sw/shop?page=4",12],[1440,"/shop?page=2",24],[820,"/shop?need=kitchen",9],
  [390,"/shop?q=EP01-A06",1],[1440,"/sw/shop?brand=multix",4],[390,"/shop?q=zero-xxyy-938472",0]);
for(const [width,path,total] of pages) {
  const res=await fetch(base+path,{headers:{"sec-ch-viewport-width":String(width)},redirect:"error"});
  assert.equal(res.status,200);
  const html=await res.text();
  const shown=new Set([...html.matchAll(/data-family="([^"]+)"/g)].map(m=>m[1]));
  const received=new Set([...html.replaceAll('\\"','"').matchAll(/"sku":"([^"]+)"/g)].map(m=>m[1]));
  const expected=new Set(shelf.filter(p=>shown.has(p.family_id)).map(p=>p.sku));
  summary.push({width,path,htmlBytes:Buffer.byteLength(html),families:shown.size,skus:received.size,
    expected:expected.size,unrelated:[...received].filter(sku=>!expected.has(sku)).length});
  assert.equal(shown.size,total);
}
console.table(summary);
const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:"block"});
  await page.addInitScript(()=>localStorage.setItem("jojo-usafi.locale.v1","en"));
  await page.route("**/*",async r=>{
    const url=new URL(r.request().url());
    if(![base,api].includes(url.origin)) return r.abort();
    if(url.searchParams.has("category")&&url.searchParams.has("_rsc"))
      await new Promise(resolve=>setTimeout(resolve,1300));
    return r.continue();
  });
  await page.goto(base+"/shop");
  await page.waitForFunction(()=>history.state?.shopEntry);
  const tile=page.locator(".shop-filter-tabs button").nth(1);
  await tile.tap();
  await page.locator(".shop-placeholder").waitFor({timeout:4000});
  await page.screenshot({path:fileURLToPath(new URL("loading.jpg",import.meta.url)),quality:90});
  await page.waitForURL(/category=/);
  await page.locator(".shop-placeholder").waitFor({state:"hidden"});
  assert.equal(await page.locator("[data-shop-grid] > [data-family]").count(),9);
} finally {await browser.close();}
assert.ok(summary.every(v=>!v.unrelated && v.skus===v.expected));
writeFileSync(new URL("payload.json",import.meta.url),JSON.stringify(summary,null,2)+"\n");
