// Run after the read-only comparisons. Only the throwaway local fixture changes.
import {session,out} from "./browser.mjs";
import {base,sql} from "./local.mjs";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const evidence=[];
assert.equal(sql("select count(*) from orders where customer_name like 'Local QA %' or customer_name='Test %_ Customer'"),"808");
const save=()=>writeFileSync(out("actions.json"),JSON.stringify(evidence,null,2)+"\n");
for(const role of ["owner","order_staff"]) {
  const {browser,page}=await session(role,"-actions");
  const entry={role};
  evidence.push(entry);
  try {
    const from=base+"/admin/";
    const sw=role==="order_staff";
    const params="?view=board&per=10&lang="+(sw?"sw":"en");
    const read=async(action)=>{
      const [r]=await Promise.all([page.waitForResponse(r=>r.url().includes("/records?")),action()]);
      assert.equal(r.status(),200);
      await page.locator("[data-results][aria-busy=false]").waitFor();
      await page.waitForTimeout(350);
      return r.json();
    };
    const badge=path=>page.locator('.admin-sidebar a[href^="/admin/'+path+'"]').first().innerText();
    const orders=await read(()=>page.goto(from+"orders"+params));
    const order=orders.columns.confirmed.rows[0];
    assert(order.name.startsWith("Local QA "));
    const card=page.locator('[data-column=confirmed] [data-order="'+order.id+'"]');
    entry.newCount=Number(sql("select count(*) from orders where state='new'"));
    assert((await badge("orders")).includes(String(entry.newCount)));
    await card.locator("button").click();
    await card.locator(".admin-undo").click();
    assert.equal(sql("select state from orders where id='"+order.id+"'"),"confirmed");
    entry.undo=true;
    const quick=page.waitForResponse(r=>r.url().endsWith("/orders/quick-action"));
    const moved=await read(async()=>{
      await card.locator("button").click();
      await card.locator(".admin-undo").waitFor();
      await page.mouse.move(0,0);
    });
    assert.equal((await quick).status(),200);
    assert.equal(sql("select state from orders where id='"+order.id+"'"),"preparing");
    assert.equal(moved.columns.confirmed.total,orders.columns.confirmed.total-1);
    assert.equal(moved.columns.preparing.total,orders.columns.preparing.total+1);
    await page.locator('[data-column=preparing] [data-order="'+order.id+'"]').waitFor();
    entry.advance=[order.number,orders.columns.confirmed.total,moved.columns.confirmed.total,moved.columns.preparing.total];
    save();
    const issues=await read(()=>page.goto(from+"order-issues"+params));
    const item=issues.columns.open.rows[0];
    assert(item.name.startsWith("Local QA "));
    const report=page.locator('[data-column=open] [data-issue="'+item.id+'"]');
    assert.equal((await report.innerText()).includes("TZS"),!sw);
    const changed=await read(()=>report.locator("button").click());
    assert.equal(changed.columns.open.total,issues.columns.open.total-1);
    assert.equal(changed.columns.resolved.total,issues.columns.resolved.total+1);
    assert.equal(sql("select status from order_issues where id='"+item.id+"'"),"resolved");
    assert((await badge("order-issues")).includes(String(changed.columns.open.total)));
    entry.resolved=[item.number,issues.columns.open.total,changed.columns.open.total,changed.columns.resolved.total];
    await page.screenshot({path:out("resolved-"+role+".jpg"),quality:80});
    console.log(entry);
  }finally{save();await browser.close();}
}
