import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { session, out } from "./browser.mjs";
import { base } from "./local.mjs";
const results=[];
const errors=[];
for (const role of ["owner","order_staff"]) {
  const {browser,page}=await session(role,"layouts");
  page.setDefaultTimeout(9000);
  page.on("pageerror",e=>errors.push(e.message));
  const network=[], images=[];
  page.on("response",r=>{
    if (r.url().includes("/records?")) network.push(r);
    if (r.url().includes("/product-media/LP-")) images.push(r);
  });
  try {
    for (const kind of ["products","inventory"]) for(const lang of ["en","sw"]) {
      const widths = role==="owner" && lang==="en"? [390,430,768,1024,1440,1920,2560,3440]:[390,1440,2560];
      for(const width of widths) {
        await page.goto("about:blank");
        await page.setViewportSize({width,height:width<500?880:1000});
        for(const view of ["list","board"]) {
          const info={role,kind,lang,width,view};
          console.log(Object.values(info).join(" "));
          const url=base+"/admin/"+kind+"?lang="+lang+"&per=10&view="+view+"&page=1";
          network.length=0;images.length=0;
          const response=await page.goto(url);
          const html=await response.text();
          assert(!/LP-\d{3}/.test(html),"page response contains catalogue");
          if(role==="order_staff") {
            await page.getByText(lang==="sw"?"Huna ruhusa ya kuona katalogi":"You don’t have access to the catalogue").first().waitFor();
            assert.equal(network.length,0);
            assert.equal(await page.locator("[data-sku]").count(),0);
            const denied=await page.request.get(url.replace("?","/records?")+"&filter=no-cost");
            assert.equal(denied.status(),403);
            assert.equal((await denied.body()).length,0);
            info.refused=403;
          } else {
            await page.locator("[data-results][aria-busy=false]").waitFor();
            await page.evaluate(()=>document.fonts.ready);
            await page.waitForTimeout(570);
            assert.equal(network.length,1);
            const res=network[0], data=await res.json();
            assert.match(res.headers()["cache-control"],/private, no-store/);
            assert(!/unit_cost|profit|unitCost|currentCost/.test(JSON.stringify(data)));
            assert.equal(data.total,213);
            if(view==="list") {
              assert.equal(data.rows.length,10);
              assert.deepEqual(data.columns,{});
            } else {
              assert.equal(data.rows.length,0);
              assert.equal(Object.keys(data.columns).length,3);
              for (const col of Object.values(data.columns)) assert.equal(col.rows.length,10);
            }
            if(kind==="inventory") assert(!/missingCost|no-cost/.test(JSON.stringify(data)));
            const layout=await page.evaluate(()=>{
              const cols=[...document.querySelectorAll("[data-column]")];
              const rows=[...document.querySelectorAll("[data-sku]")];
              const photos=rows.flatMap(row=>[...row.querySelectorAll("img")]);
              const track=cols[0]?.parentElement;
              const rect=el=>el.getBoundingClientRect();
              const controls=[...document.querySelectorAll("[data-page-bar] button,[data-admin-toolbar] select,[data-admin-toolbar] button[role=radio]")].filter(b=>b.offsetWidth);
              return {
                overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                rows:rows.length,
                minTarget:Math.min(...controls.flatMap(b=>[b.offsetWidth,b.offsetHeight])),
                text:cols.length?cols.map(c=>c.querySelector("h3").innerText.replace(/\s+/g," ")):document.querySelector("[data-page-bar] [role=status]").innerText,
                lane:cols[0]?.offsetWidth, track:track?.clientWidth,
                tabular:getComputedStyle(document.querySelector("[data-page-bar]")).fontVariantNumeric,
                badPhoto:photos.filter(img=>!img.naturalWidth||getComputedStyle(img).objectFit!=="contain"||
                  rect(img).width>rect(img.parentElement).width+1||rect(img).height>rect(img.parentElement).height+1).length,
                visible:rows.filter(row=>{const b=rect(row);return b.top<innerHeight&&b.bottom>0&&b.left<innerWidth&&b.right>0}).map(r=>r.dataset.sku),
                rendered:photos.map(i=>i.closest("[data-sku]").dataset.sku)
              };
            });
            const requested=[...new Set(images.map(r=>r.url().match(/LP-\d+/)[0]))];
            Object.assign(info,layout,{requests:network.length,bytes:(await res.body()).length,requested});
            assert.equal(layout.rows,view==="list"?10:30);
            assert(layout.overflow<=0);
            assert(layout.minTarget>=44);
            assert.match(layout.tabular,/tabular-nums/);
            assert.equal(layout.badPhoto,0);
            assert(requested.length>0);
            assert(images.every(r=>r.status()===200));
            assert(requested.every(sku=>layout.visible.includes(sku)),JSON.stringify(info));
            assert.deepEqual(requested.sort(),layout.rendered.sort());
            if(view==="board") {
              assert.match(layout.text[0],kind==="products"?(lang==="en"?/Active/:/Inatumika/):(lang==="en"?/Out of stock/:/Imeisha/));
              if(width<500) assert(Math.abs(layout.track-layout.lane)<=8);
            } else assert.match(layout.text,lang==="en"?/Showing/:/Inaonyesha/);
          }
          if ((role==="owner" && [390,1440,2560].includes(width)) || (role==="order_staff" && width===390 && lang==="sw" && view==="board")) {
            await page.screenshot({path:out([role,kind,lang,width,view].join("-")+".jpg"),quality:81});
          }
          results.push(info);
          writeFileSync(out("matrix.json"),JSON.stringify({results,errors},null,2)+"\n");
        }
      }
    }
  } finally {await browser.close()}
}
assert.deepEqual(errors,[]);
console.log("PASS",results.length);
