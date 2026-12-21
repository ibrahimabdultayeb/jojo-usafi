import assert from "node:assert/strict";
import { sql, login, anon } from "./local.mjs";
import { writeFileSync } from "node:fs";
const log = {};
const fixture = table => JSON.parse(sql("select json_agg(t) from ("+table+") t"));
const orders = fixture("select * from orders order by placed_at desc,id");
const issues = fixture("select i.*,o.order_number from order_issues i join orders o on o.id=i.order_id order by i.created_at,i.id");
assert.equal(orders.length,808);
assert.equal(issues.length,808);
const open = issues.filter(i=>i.status==="open");
const labels = {damaged:"Damaged item",wrong_item:"Wrong item",missing_item:"Missing item",other:"Other"};
const strip = text => text.toLowerCase().replace(/\s/g,"");
const call = (client,extra={}) => client.rpc("jojo_order_page",{
  p_issues:false,p_filters:{},p_sort:"newest",p_page:1,p_per:25,p_view:"list",...extra
});
for (const role of ["anon","nonstaff","owner","order_staff"]) {
  const client = role==="anon" ? anon() : (await login(role)).client;
  if (role==="anon" || role==="nonstaff") {
    for (const p_issues of [true,false]) {
      const {error}=await call(client,{p_issues});
      assert.equal(error?.code,"42501");
    }
    log[role]="Both denied (42501)";
    continue;
  }
  const read = async args => {
    const {data,error}=await call(client,args);
    if (error) throw Error(error.message);
    return data;
  };
  let checks=0;
  async function compare(expected,args) {
    const actual=await read(args);
    const per=args.p_per??25;
    const page=Math.max(1,Math.min(Math.ceil(expected.length/per),args.p_page??1));
    assert.equal(actual.total,expected.length);
    assert.equal(actual.page,page);
    assert.deepEqual(actual.rows.map(r=>r.id),expected.slice((page-1)*per,page*per).map(r=>r.id));
    assert.deepEqual(actual.columns,{});
    checks++;
    return actual;
  }
  const main=await compare(orders,{});
  assert.equal(main.all,808);
  assert.equal(main.oldest,orders.findLast(o=>["new","awaiting_confirmation"].includes(o.state)).id);
  assert.equal(Object.keys(main.counts).length,8);
  assert.equal(main.zones.length,2);
  for (const p_per of [10,25,50,100]) {
    for (const p_page of [1,3,2147483647]) {
      await compare(orders,{p_per,p_page});
      await compare(open,{p_per,p_page,p_issues:true,p_sort:"oldest"});
    }
  }
  await compare([...orders].sort((a,b)=>a.total_tzs===b.total_tzs?0:b.total_tzs-a.total_tzs),{p_sort:"total"});
  await compare([...orders].sort((a,b)=>Date.parse(a.placed_at)-Date.parse(b.placed_at)),{p_sort:"oldest"});
  await compare([...open].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)),{p_issues:true});
  for (const q of ["JU- 000 808","%_","\tlocal qa 80","0700 000801","8010700"," +255 700","absent","\u00a0"]) {
    await compare(orders.filter(o=>strip([o.order_number,o.customer_name,o.customer_phone_display??o.customer_phone_e164].join(" ")).includes(strip(q))),{p_filters:{q}});
  }
  for (const q of ["ju-000 801","damageditem","LoCalre port 801","_","none found","otherLocal"]) {
    await compare(open.filter(i=>strip([i.order_number,labels[i.kind],i.message].join(" ")).includes(strip(q))),
      {p_issues:true,p_sort:"oldest",p_filters:{q,labels}});
  }
  await compare(open.filter(i=>i.kind==="other"),{p_issues:true,p_sort:"oldest",p_filters:{filter:["other"]}});
  const multi=await compare(orders.filter(o=>["new","cancelled"].includes(o.state)&&o.delivery_zone_name==="Local, East"),
    {p_filters:{zone:["Local, East"],stage:["new","cancelled"]}});
  assert.equal(Object.values(multi.counts).reduce((a,b)=>a+b,0),orders.filter(o=>o.delivery_zone_name==="Local, East").length);
  await compare(orders.filter(o=>o.payment_method==="cash"),{p_filters:{payment:["paid"],method:["cash"]}});
  await compare(orders.filter(o=>o.order_number==="JU-000804"),{p_filters:{sku:"RARE"}});
  const from=orders[101].placed_at,to=orders[5].placed_at;
  await compare(orders.filter(o=>o.placed_at>=from),{p_filters:{since:from}});
  for(const by of ["placed","paid","completed","cancelled","failed"]) {
    await compare(orders.filter(o=>(o.state!=="cancelled"||by==="cancelled")&&o[by+"_at"]>=from&&o[by+"_at"]<to),
      {p_filters:{from,to,by}});
  }
  const boards=[];
  for(const p_issues of [false,true]){
    const args={p_issues,p_view:"board",p_per:10,p_sort:p_issues?"oldest":"newest"};
    const board=await read(args);
    assert.equal(board.total,808);
    assert.equal(board.rows.length,0);
    assert.equal(Object.keys(board.columns).length,p_issues?2:6);
    let sum=0;
    for(const [id,col] of Object.entries(board.columns)){
      const expected=p_issues?issues.filter(i=>i.status===id):orders.filter(o=>
        ({awaiting_confirmation:"new",cancelled:"exceptions",delivery_failed:"exceptions"}[o.state]??o.state)===id);
      assert.equal(col.total,expected.length);
      sum+=col.total;
      const second=await read({...args,p_column:id,p_page:2});
      assert.deepEqual(Object.keys(second.columns),[id]);
      const rows=col.rows.concat(second.columns[id].rows);
      assert.deepEqual(rows.map(r=>r.id),expected.slice(0,20).map(r=>r.id));
      for(const row of rows){
        assert.equal("total" in row,!p_issues||role==="owner");
        assert(!/cost|profit|reference|note|address/i.test(Object.keys(row).join(",")));
      }
      boards.push([id,col.total,col.rows.length,second.columns[id].rows.length]);
    }
    assert.equal(sum,board.total);
  }
  for(const args of [{p_per:500},{p_view:"board",p_column:"fake"},{p_issues:true,p_sort:"total"}])
    assert.equal((await call(client,args)).error?.code,"22023");
  log[role]={listComparisons:checks,boards,invalidRejected:3};
}
writeFileSync(new URL("database.json",import.meta.url),JSON.stringify(log,null,2)+"\n");
console.log("Database comparisons passed");
