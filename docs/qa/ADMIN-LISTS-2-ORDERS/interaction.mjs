import {session,out} from "./browser.mjs";
import {base} from "./local.mjs";
import assert from "node:assert/strict";
import {writeFileSync} from "node:fs";

const results=[];
const save=()=>writeFileSync(out("interaction.json"),JSON.stringify(results,null,2)+"\n");
for(const role of ["owner","order_staff"]) {
  const {browser,page}=await session(role,"-interaction");
  const settle=async()=>{
    await page.locator("[data-results][aria-busy=false]").waitFor();
    await page.waitForTimeout(450);
  };
  const change=async action=>{
    const [response]=await Promise.all([page.waitForResponse(r=>r.url().includes("/records?")),action()]);
    assert.equal(response.status(),200);
    await settle();
    return response.json();
  };
  try {
    for(const path of ["orders","order-issues"]){
      const issues=path==="order-issues";
      const url=base+"/admin/"+path;
      const entry={role,path,back:[],swipe:[],filters:[]};
      results.push(entry);
      const row=issues?"[data-issue]":"[data-order]";
      const html=await (await page.request.get(url)).text();
      assert(!/JU-\d{6}/.test(html));
      entry.initialHtmlOrders=0;
      for(const width of [1440,390]){
        await page.setViewportSize({width,height:900});
        const phone=width===390;
        const lang=phone?"sw":"en";
        await change(()=>page.goto(url+"?per=25&page=3&lang="+lang));
        const link=page.locator(row+" a").nth(14);
        await link.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        await page.waitForTimeout(450);
        const top=await page.evaluate(()=>scrollY),before=page.url();
        assert(top>200);
        await link.click();
        await page.waitForURL(/orders\/[0-9a-f-]+\?/);
        await page.locator("[data-order-stage]").waitFor();
        await page.goBack();
        await page.waitForURL(before);
        await settle();
        const after=await page.evaluate(()=>scrollY);
        entry.back.push({width,top,after,query:new URL(before).search});
        console.log("Back",role,path,width,top,after);
        assert(Math.abs(after-top)<=2);
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.waitForTimeout(400);
        const trigger=page.locator("[data-admin-toolbar] [aria-haspopup]");
        const bar=page.locator("[data-page-bar]");
        const controls=page.locator("[data-admin-toolbar]");
        const sample=()=>page.evaluate(()=>{
          const boxes=["h1","[data-admin-toolbar]","[data-page-bar]"].map(selector=>{
            const box=document.querySelector(selector).getBoundingClientRect();
            return [box.x,box.y,box.width,box.height];
          });
          return boxes;
        });
        await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
        await page.waitForTimeout(350);
        const first=await sample();
        await trigger.press("Enter");
        const dialog=page.getByRole("dialog");
        await dialog.waitFor();
        await page.waitForTimeout(450);
        await page.evaluate(()=>{
          window.filterFrames=[];
          const run=()=>{
            const boxes=["h1","[data-admin-toolbar]","[data-page-bar]"].map(s=>{
              const box=document.querySelector(s).getBoundingClientRect();
              return [box.x,box.y,box.width,box.height];
            });
            window.filterFrames.push(boxes);
            window.filterSample=requestAnimationFrame(run);
          };
          run();
        });
        await change(()=>dialog.locator('input[type="checkbox"]').first().check());
        assert.equal(new URL(page.url()).searchParams.get("page"),"1");
        const frames=await page.evaluate(()=>{cancelAnimationFrame(window.filterSample);return window.filterFrames});
        await page.keyboard.press("Escape");
        await page.waitForTimeout(520);
        const end=await sample();
        const shift=Math.max(...[...frames,end].flatMap(frame=>first.flatMap((box,i)=>box.map((x,j)=>Math.abs(x-frame[i][j])))));
        entry.filters.push({width,first,end,shift,frames:frames.length,scroll:await page.evaluate(()=>scrollY)});
        console.log("Filter",role,path,width,shift);
        await bar.waitFor();
        assert(await controls.isVisible());
        save();
      }
      await change(()=>page.goto(url+"?per=10&view=board&lang=en"));
      await page.waitForTimeout(500);
      const touch=await page.context().newCDPSession(page);
      await touch.send("Emulation.setTouchEmulationEnabled",{enabled:true});
      for(let i=0;i<13;i++){
        await touch.send("Input.dispatchTouchEvent",{type:i?"touchMove":"touchStart",touchPoints:[{x:325-i*21,y:650}]});
        await page.waitForTimeout(32);
      }
      await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
      await page.waitForTimeout(900);
      const lane=issues?"resolved":"confirmed";
      assert.equal(new URL(page.url()).searchParams.get("lane"),lane);
      await page.reload();
      await settle();
      const box=await page.locator('[data-column="'+lane+'"]').boundingBox();
      assert(box.x>0&&box.x<55);
      entry.swipe.push({lane,x:box.x});
      await touch.send("Emulation.setTouchEmulationEnabled",{enabled:false});
      await touch.detach();
      await page.setViewportSize({width:1440,height:900});
      await change(()=>page.goto(url+"?per=25&page=2&lang=en"));
      const footer=page.locator("[data-pager=bottom]");
      await change(()=>footer.getByRole("button",{name:"Next",exact:true}).click());
      await page.waitForTimeout(1000);
      assert.equal(new URL(page.url()).searchParams.get("page"),"3");
      entry.bottom=await page.evaluate(()=>({tag:document.activeElement.getAttribute("role"),y:document.querySelector("[data-admin-toolbar]").getBoundingClientRect().y}));
      assert.equal(entry.bottom.tag,"region");
      assert(entry.bottom.y>0 && entry.bottom.y<200);
      await page.route("**/"+path+"/records?*",r=>r.fulfill({status:503}),{times:1});
      await page.getByRole("searchbox").fill("JU-000801");
      await page.locator("[data-results] [role=alert]").waitFor();
      assert.equal(await page.locator(row).count(),0);
      const found=await change(()=>page.locator("[data-results] button").click());
      assert.equal(found.rows[0].number,"JU-000801");
      entry.retry="503, then one matching record";
      const board=await change(()=>page.goto(url+"?lang=sw&view=board&q=missing-qa-nothing"));
      assert.equal(board.total,0);
      assert.equal(await page.locator(row).count(),0);
      entry.emptyBoard=true;
      save();
    }
  }finally{save();await browser.close();}
}
assert(results.every(item=>item.filters.every(f=>f.shift<1)));
