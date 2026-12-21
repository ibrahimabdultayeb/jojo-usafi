import { anon, login, sql } from "./local.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const file = path => readFileSync(new URL(path,import.meta.url),"utf8");
const name = "jojo_stock_forecast_page";
const results = {};
if (sql("select count(*) from products") === "0") sql(file("fixture.sql"));
assert.equal(sql("select count(*) from products where sku like 'AL-%'"),"201");
const migration = file("../../../supabase/migrations/20261222160000_paged_stock_forecast.sql");
const exists = () => sql("select count(*) from pg_proc where proname='jojo_stock_forecast_page'");
if (exists() === "0") sql(migration);
const {client:owner} = await login("owner");
const {client:staff} = await login("order_staff");
const {client:other} = await login("nonstaff");
const page = async (args={},client=owner) => (await client.rpc(name,args).throwOnError()).data;
const counts = {out:50,now:50,soon:50,stocked:51};
for (const [role,client] of [["owner",owner],["order_staff",staff]]) {
  const original = (await client.rpc("jojo_stock_forecast").throwOnError()).data;
  const rank = r => r.suggested ? 0 : r.available === 0 ? 1 : r.pace ? 2 : 3;
  const expected = original.rows.filter(r => r.lifecycle === "active").sort((a,b) =>
    rank(a)-rank(b) || (a.orderBy??"").localeCompare(b.orderBy??"") ||
    (b.views??0)-(a.views??0) || a.sku.localeCompare(b.sku));
  const rows = [];
  for (let i=1;i<=9;i++) {
    const result = await page({p_page:i}, client);
    assert.equal(result.total,201);
    assert.deepEqual(result.counts,counts);
    assert.equal(result.rows.length,i===9 ? 1 : 25);
    assert.deepEqual(result.columns,{});
    rows.push(...result.rows);
  }
  assert.deepEqual(rows,expected);
  const board = await page({p_view:"board",p_per:10},client);
  assert.deepEqual(board.rows,[]);
  for (const stage of Object.keys(counts)) {
    const group = expected.filter(r => stage === (r.available===0 ? "out" : !r.suggested ? "stocked" :
      r.orderBy<=original.today ? "now" : "soon"));
    assert.deepEqual(board.columns[stage],group.slice(0,10));
    const more = await page({p_view:"board",p_per:10,p_page:2,p_column:stage},client);
    assert.deepEqual(more.columns,{[stage]:group.slice(10,20)});
  }
  if (role==="order_staff") {
    for (const key of ["slowValue","slowCount","suppliers","stockValueTzs","lastSaleDays","slow"])
      assert(!JSON.stringify(board).includes('"'+key+'"'));
    assert.equal((await client.rpc(name,{p_slow:true})).error.code,"42501");
  } else {
    assert.equal(board.slowCount,50);
    assert.equal((await page({p_slow:true})).total,50);
  }
  results[role] = {identicalRows:rows.length,counts,board:"first and second page of every column match",access:"pass"};
}
for (const client of [anon(),other]) assert.equal((await client.rpc(name)).error.code,"42501");
assert.equal((await owner.rpc(name,{p_per:200})).error.code,"22023");
assert.equal((await page({p_q:" al-199 "})).total,1);
assert.equal((await page({p_q:"SOAP"})).total,50);
assert.equal((await page({p_q:"%_"})).total,0);
assert.equal((await page({p_stages:["now","soon"],p_page:80})).page,4);
assert.equal((await page({p_sort:"sku",p_page:2})).rows[0].sku,"AL-026");
assert.equal((await page({p_sort:"name"})).rows[0].name.startsWith("Cleaning"),true);
assert.equal((await page({p_sort:"available"})).rows[0].available,0);
results.filters = "search, literal wildcards, multi-stage, slow, clamping, invalid size, all sorts passed";
results.denied = ["anonymous","nonstaff","order staff slow stock"];
sql(file("rollback.sql"));
assert.equal(exists(),"0");
assert.equal((await owner.rpc("jojo_stock_forecast").throwOnError()).data.rows.length,201);
sql(migration);
assert.equal(exists(),"1");
assert.equal((await page()).total,201);
results.rollback = "dropped, original still returned 201, reapplied and read 201 total";
console.log(results);
writeFileSync(new URL("database.json",import.meta.url),JSON.stringify(results,null,2)+"\n");
