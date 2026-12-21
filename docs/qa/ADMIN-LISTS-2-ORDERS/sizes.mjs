// Exercise all requested widths and sizes after the separate action checks.
import { session,out } from "./browser.mjs";
import { base,sql } from "./local.mjs";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const role=process.argv[2];
assert(["owner","order_staff"].includes(role));
const log=[];
const {page,browser}=await session(role,"-sizes");
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
const save=()=>writeFileSync(out("sizes-"+role+".json"),JSON.stringify({role,log,errors},null,2)+"\n");
try{
  await page.emulateMedia({reducedMotion:"reduce"});
  for(const path of ["orders","order-issues"]) {
    const issues=path==="order-issues",url=base+"/admin/"+path;
    const row=issues?"[data-issue]":"[data-order]";
    const total=Number(sql(issues?"select count(*) from order_issues where status='open'":"select count(*) from orders"));
    const boardTotal=Number(sql(issues?"select count(*) from order_issues":"select count(*) from orders"));
    for(const lang of ["en","sw"]) {
      await page.goto(url+"?lang="+lang+"&view=list&per=25&page=1");
      await page.locator("[data-results][aria-busy=false]").waitFor();
      await page.waitForTimeout(500);
      for(const width of [390,1440,2560]){
        await page.setViewportSize({width,height:width===390?890:980});
        for (const size of [10,25,50,100]){
          const pages=Math.ceil(total/size);
          const entry={path,lang,width,size,total,pages:[],board:[]};
          for(const number of [1,Math.ceil(pages/2),pages,0]){
            const board=number===0;
            const search=new URLSearchParams({lang,view:board?"board":"list",per:String(size),page:String(number||1)});
            const received=page.waitForResponse(r=>r.url()===url+"/records?"+search);
            await page.evaluate(query=>history.pushState(null,"","?"+query),String(search));
            const response=await received;
            assert.equal(response.status(),200);
            const data=await response.json();
            assert.equal(data.total,board?boardTotal:total);
            assert.equal(data.page,number||1);
            const groups=Object.values(data.columns);
            assert.equal(groups.length,board?(issues?2:6):0);
            for(const group of groups) assert.equal(group.rows.length,Math.min(group.total,size));
            const count=board?groups.reduce((n,g)=>n+g.rows.length,0):Math.min(total-(number-1)*size,size);
            assert.equal(data.rows.length,board?0:count);
            await page.waitForFunction(([row,count,board])=>{
              const active=document.querySelector('[data-results][aria-busy=false] [data-active=true]');
              return active && !!active.querySelector("[data-column]")===board && active.querySelectorAll(row).length===count;
            },[row,count,board]);
            await page.waitForTimeout(150);
            const geometry=await page.evaluate(()=>{
              const columns=document.querySelectorAll("[data-active=true] [data-column]");
              return {width:innerWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
                lane:columns[0]?.offsetWidth,track:columns[0]?.parentElement.clientWidth};
            });
            assert.equal(geometry.width,width);
            assert(geometry.overflow<=0);
            if(board&&width===390)assert(Math.abs(geometry.lane-geometry.track)<=8);
            if(board)entry.board=groups.map(g=>g.rows.length);
            else entry.pages.push([number,count]);
          }
          log.push(entry);
          save();
        }
        console.log(role,path,lang,width,log.length);
      }
    }
  }
  assert.deepEqual(errors,[]);
  assert.equal(log.length,48);
}finally{save();await browser.close();}
