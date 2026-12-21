import { session, out } from "./browser.mjs";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";

import { base } from "./local.mjs";
const path = process.argv[2];
assert(["orders","order-issues"].includes(path));
const issues = path==="order-issues";
const url = base+"/admin/"+path;
const lanes=issues?["open","resolved"]:["new","confirmed","preparing","out_for_delivery","completed","exceptions"];
const row=issues?"[data-issue]":"[data-order]";
const proof = { matrix:[], frames:[], network:[], errors:[] };
const save = () => writeFileSync(out(path+"-browser.json"), JSON.stringify(proof,null,2)+"\n");
const list = '[data-results][aria-busy=false]';
const bar = "[data-admin-toolbar]";
const records = r => r.url().includes("/"+path+"/records?");
for (const role of ["owner","order_staff"]) {
  const {page,browser} = await session(role,"-"+path);
  const owner = role==="owner";
  page.on("pageerror",e => proof.errors.push(e.message));
  const traffic = [];
  page.on("response",r=>{if(records(r)) traffic.push(r)});
  const radio = index => page.locator(bar+" [role=radio]:visible").nth(index);
  async function checkNetwork(response) {
    const body = await response.json();
    const u = new URL(response.url()), q = u.searchParams;
    const size = Number(q.get("per")), view = q.get("view"), column = q.get("column");
    const lengths = Object.fromEntries(Object.entries(body.columns).map(([id,g])=>[id,g.rows.length]));
    const length = body.rows.length;
    assert.match(response.headers()["cache-control"],/private, no-store/);
    if (!owner && issues) for (const r of [...body.rows,...Object.values(body.columns).flatMap(c=>c.rows)]) assert(!("total" in r));
    assert(!/"(profit|cost|reference|staffNote)"/i.test(JSON.stringify(body)));
    if (view==="list") {
      assert.deepEqual(lengths,{});
      assert.equal(length,Math.min(size,Math.max(0,body.total-(body.page-1)*size)));
    } else {
      assert.equal(length,0);
      if (column) assert.deepEqual(Object.keys(lengths),[column]);
      else assert.equal(Object.keys(lengths).length,lanes.length);
      for (const n of Object.values(lengths)) assert(n<=size);
    }
    proof.network.push({role,query:u.search,bytes:(await response.body()).length,total:body.total,length,lengths});
    return body;
  }
  async function settled() {
    await page.locator(list).waitFor();
    await page.waitForFunction(()=>!document.querySelector("[data-page-frame] [inert]"));
    await page.waitForTimeout(105);
  }
  async function update(action) {
    const start = traffic.length;
    const [response] = await Promise.all([page.waitForResponse(records),action()]);
    const body = await checkNetwork(response);
    await settled();
    assert.equal(traffic.length-start,1,"expected a single page request");
    return body;
  }
  async function measure(label, action) {
    await page.evaluate(()=>{
      window.alFrames=[];
      const box = selector => {
        const rect=document.querySelector(selector)?.getBoundingClientRect();
        return rect && [rect.x,rect.y,rect.width,rect.height];
      };
      function record() {
        const frame=document.querySelector("[data-page-frame]");
        window.alFrames.push({ boxes:["h1","[data-admin-toolbar]","[data-page-bar]"].map(box),
          height:frame?.offsetHeight, opacity:[...frame.children].map(el=>Number(getComputedStyle(el).opacity)) });
        window.alFrame=requestAnimationFrame(record);
      }
      record();
    });
    const body = await update(action);
    await page.waitForTimeout(240);
    const frames = await page.evaluate(()=>{cancelAnimationFrame(window.alFrame);return window.alFrames});
    const shifts = frames[0].boxes.map((first,i)=>Math.max(...frames.flatMap(f=>f.boxes[i].map((x,j)=>Math.abs(x-first[j])))));
    const heights = new Set(frames.map(f=>f.height));
    const mixed = frames.filter(f=>f.opacity.length===2 && f.opacity.every(x=>x>0 && x<1)).length;
    const info = {role,label,frames:frames.length,shifts,heightSamples:heights.size,mixed};
    proof.frames.push(info);
    console.log(info);
    save();
    assert(Math.max(...shifts)<1,"heading / toolbar / pager moved");
    assert(mixed>0,"missing crossfade");
    assert(frames.every(f=>Math.max(...f.opacity)>0.35),"blank frame");
    if (label.includes("reduced")) assert(heights.size<=2,"unexpected reduced-motion height animation");
    if (!label.includes("reduced") && !label.endsWith("page")) assert(heights.size>2,"missing height transition");
    return body;
  }
  try {
    if(!process.argv.includes("--actions")) for (const lang of ["en","sw"]) {
      const sw = lang==="sw";
      await page.setViewportSize({width:1440,height:960});
      await update(()=>page.goto(url+"?lang="+lang+"&per=10&view=list&page=1"));
      await page.waitForTimeout(700);
      const widths = owner && !sw ? [1440,2560,390,430,768,1024,1920,3440] : [1440,2560,390];
      for (const width of widths) {
        for (const collapsed of [false,true]) {
          await page.setViewportSize({width:1440,height:960});
          const toggle = page.locator(".admin-sidebar-toggle");
          if ((await toggle.getAttribute("aria-expanded")==="true") === collapsed) {
            await toggle.click();
            await page.waitForTimeout(460);
          }
          await page.setViewportSize({width,height:width<500?890:1000});
          await page.waitForTimeout(440);
          for (const view of ["list","board"]) {
            if (view==="board") await update(()=>radio(0).press("ArrowRight"));
            const count = await page.locator(row).count();
            assert.equal(count,view==="list"?10:10*lanes.length);
            const details = await page.evaluate(()=>{
              const columns = [...document.querySelectorAll("[data-column]")];
              const buttons=[...document.querySelectorAll("[data-pager] button,[data-admin-toolbar] [role=radio], [data-admin-toolbar] select")].filter(b=>b.offsetWidth);
              const track = columns[0]?.parentElement;
              return { overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                collapsed:document.querySelector(".admin-workspace").dataset.sidebarCollapsed,
                minTarget:Math.min(...buttons.flatMap(b=>[b.offsetHeight,b.offsetWidth])),
                headings:columns.map(c=>c.querySelector("h3").innerText.replace(/\s+/g," ")),
                track:track?.clientWidth, lane:columns[0]?.offsetWidth,
                viewport:innerWidth,
              };
            });
            assert(details.overflow<=0);
            assert.equal(details.viewport,width);
            assert.equal(details.collapsed,String(collapsed));
            assert(details.minTarget>=44);
            if (view==="board") {
              assert.equal(details.headings.length,lanes.length);
              if (width<500) assert(Math.abs(details.track-details.lane)<=8);
            } else assert((await page.locator('[data-pager=top]').innerText()).includes(sw?"Inaonyesha":"Showing"));
            proof.matrix.push({role,lang,width,collapsed,view,count,...details});
            console.log(role,lang,width,collapsed,view);
            if ([390,1440,2560].includes(width) && collapsed===(width===2560)) {
              await page.screenshot({path:out([path,role,lang,width,view].join("-")+".jpg"),quality:79});
            }
          }
          await update(()=>radio(1).press("ArrowLeft"));
          save();
        }
      }
    }
    if(process.argv.includes("--matrix")) continue;
    await page.setViewportSize({width:1440,height:1000});
    const select = page.locator(bar+" select");
    const go = n=>page.locator('[data-pager=top] button:visible').filter({hasText:new RegExp("^"+n+"$")}).click();
    await update(()=>page.goto(url+"?lang=en&per=10"));
    await page.waitForTimeout(650);
    await measure("page",()=>go(2));
    await measure("size",()=>select.selectOption("25"));
    await measure("view",()=>radio(1).click());
    await page.emulateMedia({reducedMotion:"reduce"});
    await measure("reduced view",()=>radio(0).click());
    await page.emulateMedia({reducedMotion:"no-preference"});
    const total=issues?404:808;
    for (const size of [10,25,50,100]) {
      const first = await update(()=>select.selectOption(String(size)));
      assert.equal(first.page,1);
      assert.equal(first.rows.length,size);
      assert.equal(first.total,total);
      const pages=Math.ceil(total/size), mid=Math.ceil(pages/2);
      const middle=await update(()=>page.goto(url+"?lang=en&per="+size+"&page="+mid));
      assert.equal(middle.page,mid);
      assert.equal(middle.rows.length,size);
      const last=await update(()=>go(pages));
      assert.equal(last.rows.length,total-(pages-1)*size);
      await update(()=>go(1));
    }
    await update(()=>radio(1).click());
    for (const size of [50,25,100,10]) {
      const board = await update(()=>select.selectOption(String(size)));
      for (const group of Object.values(board.columns)) assert.equal(group.rows.length,Math.min(size,group.total));
    }
    for (const key of lanes) {
      const col=page.locator('[data-column="'+key+'"]');
      const extra = await update(()=>col.locator(":scope > [role=status] button").click());
      assert.deepEqual(Object.keys(extra.columns),[key]);
      assert.equal(await col.locator(row).count(),20);
    }
    await page.goBack();
    await page.waitForFunction(([selector,n])=>document.querySelectorAll(selector).length===n,[row,lanes.length*20-10]);
    await page.reload();
    await settled();
    assert.equal(await page.locator(row).count(),lanes.length*20-10);
    await page.evaluate(()=>window.scrollTo(0,0));
    await update(()=>radio(0).click());
    const search=page.getByRole("searchbox");
    const none=await measure("empty filter",()=>search.fill("NoSuchRecordAL2"));
    assert.equal(none.total,0);
    assert.equal(await page.locator(row).count(),0);
    await update(()=>search.fill(""));
    await update(()=>page.goto(url+"?lang=sw"));
    assert.equal(await select.inputValue(),"10");
    await page.setViewportSize({width:390,height:890});
    await update(()=>page.goto(url+"?lang=sw&per=25&page=2"));
    assert.equal(await select.inputValue(),"25");
    await page.waitForTimeout(650);
    await measure("mobile page",()=>go(3));
    await measure("mobile size",()=>select.selectOption("10"));
    await measure("mobile view",()=>radio(1).click());
    proof[role]="sizes, first / middle / last, empty search, all column appends, Back, reload and saved size passed";
    assert.deepEqual(proof.errors,[]);
  } finally {
    save();
    await browser.close();
  }
}
