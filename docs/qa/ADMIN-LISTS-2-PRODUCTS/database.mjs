import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { sql, anon, login } from "./local.mjs";

const migration = readFileSync("supabase/migrations/20261222180000_catalogue_pages.sql","utf8");
const rpc = "jojo_catalogue_page";
const exists = () => sql("select count(*) from pg_proc where proname='jojo_catalogue_page'") === "1";
assert.equal(sql("select count(*) from public.products where sku like 'LP-%'"),"213");
if (!exists()) sql(migration);
const owner = (await login("owner")).client;
const proof = { checks:0, columns:{}, refused:[], sorts:{}, searches:[] };
async function read(args) {
  const {data,error}=await owner.rpc(rpc,args);
  assert.ifError(error);
  assert(!/unit_cost|profit|1789\b/.test(JSON.stringify(data).replaceAll(/"[0-9a-f-]{36}"/g,'""')));
  proof.checks++;
  return data;
}
const clean = s=>s.toLowerCase().replace(/\s/g,"");
const raw=sql(`select json_agg(t) from (
  select p.sku,p.display_name as name,b.name as brand,c.name as category,p.pack_size_label as pack,p.ean,p.itf14,
    p.storefront_visible as visible,p.lifecycle,coalesce(p.offer_price_tzs,p.price_tzs) as price,
    coalesce(i.available,0) as available,coalesce(i.reserved,0) as reserved,p.low_stock_threshold as threshold,
    (pm.id is null) as missing from products p join brands b on b.id=p.brand_id
    join categories c on c.id=p.category_id left join inventory i on p.id=i.product_id
    left join product_media pm on p.id=pm.product_id order by p.sku) t`);
const all=JSON.parse(raw);
assert.equal(all.length,213);
const skus = xs=>xs.map(x=>x.sku);
for(const p_list of ["products","inventory"]) {
  const prod=p_list==="products", defaults={p_list,p_per:10,p_sort:prod?"catalogue":"name"};
  const readPage=opts=>read({...defaults,...opts});
  const tags = r=>{
    const out=!r.available,low=!out&&r.available<=r.threshold;
    const n=Number(r.sku.slice(3));
    return prod ? [out&&"out-of-stock",low&&"low-stock",!r.visible&&"hidden",r.missing&&"missing-image",
      (low||out||!r.visible||r.missing)&&"attention",(! (n%4)||!(n%5))&&"no-cost"]
        : [out?"out":low?"low":"healthy",!!r.reserved&&"reserved"];
  };
  const ordered=(sort,rows)=>[...rows].sort((a,b)=>{
    if(sort==="sku"||sort==="catalogue")return a.sku.localeCompare(b.sku);
    if(sort==="price")return a.price-b.price;
    const delta=sort==="reserved"?b.reserved-a.reserved:sort==="available"?a.available-b.available:0;
    return delta||(sort==="name"||!prod?a.name.localeCompare(b.name):0)||(!prod?a.pack.localeCompare(b.pack):0);
  });
  async function compare(args,rows) {
    const got=await readPage(args);
    const start=(got.page-1)*10;
    assert.equal(got.total,rows.length);
    assert.deepEqual(skus(got.records),skus(ordered(args.p_sort??defaults.p_sort,rows).slice(start,start+10)));
    return got;
  }
  for(const page of [1,10,22,2147483647]) assert.equal((await compare({p_page:page},all)).page, Math.min(page,22));
  proof.sorts[p_list]=prod?["catalogue","name","sku","price","available"]:["name","sku","available","reserved"];
  for (const p_sort of proof.sorts[p_list]) await compare({p_sort,p_page:7},all);
  const initial=await readPage({p_view:"board"});
  proof.columns[p_list]=initial.counts;
  assert.equal(initial.records.length,30);
  for (const lane of Object.keys(initial.counts)) {
    const group=all.filter(r=>(prod?(r.lifecycle==="archived"?"archived":r.visible&&r.lifecycle==="active"?"active":"hidden"):tags(r)[0])===lane);
    assert.equal(initial.counts[lane],group.length);
    const second=await readPage({p_view:"board",p_column:lane,p_page:2});
    assert(second.records.every(r=>r.lane===lane));
    assert.deepEqual(skus([...initial.records.filter(r=>r.lane===lane),...second.records]),skus(ordered(defaults.p_sort,group).slice(0,20)));
  }
  for(const p_q of [" l P - 2 1 3 ","kI JaNi","home caRe","2 L","50000187","12345678900133","dish soap","%","_","LP-999"]) {
    const matches=all.filter(r=>clean((prod?[r.name,r.sku,r.brand,r.pack,r.category,r.ean,r.itf14]:[r.sku,r.name,r.brand,r.pack,r.ean,r.itf14,r.category]).join(" ")).includes(clean(p_q)));
    await compare({p_q},matches);
    proof.searches.push({p_list,p_q,matches:matches.length});
  }
  for(const filter of new Set(all.flatMap(tags).filter(Boolean))) {
    const rows=all.filter(r=>tags(r).includes(filter));
    assert.equal(initial.statuses[filter],rows.length);
    await compare({p_filters:[filter]},rows);
  }
  const filters=prod?["low-stock","hidden"]:["low","reserved"];
  const context=all.filter(r=>r.brand==="Local, blue"&&(!prod||r.category==="Kitchen"));
  const combo=await compare({p_filters:filters,p_brands:["Local, blue"],p_categories:prod?["Kitchen"]:[]},
    context.filter(r=>filters.some(f=>tags(r).includes(f))));
  assert.equal(combo.context,context.length);
}
for(const role of ["anon","nonstaff","order_staff","manager"]) {
  const client=role==="anon"?anon():(await login(role)).client;
  for(const p_list of ["products","inventory"]) {
    const {error,data}=await client.rpc(rpc,{p_list,p_view:"board"});
    if(role==="manager") {assert.ifError(error);assert.equal(data.total,213)}
    else {assert.equal(error?.code,"42501"); assert.equal(data,null);proof.refused.push({role,p_list})}
  }
}
for(const opts of [{p_per:500},{p_column:"hidden"},{p_view:"board",p_column:"invalid"}]) {
  const {error}=await owner.rpc(rpc,{p_list:"products",...opts});
  assert.equal(error?.code,"22023");
}
sql(readFileSync(new URL("./rollback.sql",import.meta.url),"utf8"));
assert(!exists());
sql(migration+"\nnotify pgrst, 'reload schema';");
assert(exists());
assert.equal((await read({p_list:"products"})).total,213);
proof.rollback="removed, reapplied, 213 products still present";
writeFileSync(new URL("./database.json",import.meta.url),JSON.stringify(proof,null,2)+"\n");
console.log(proof.checks,proof.columns,proof.rollback);
