// Extra choices solely in the verified worktree-private stack. No existing
// product, family or zone is changed. Keep their audit history intact.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { sql } from "../ADMIN-LISTS-2-PRODUCTS/local.mjs";

export async function withChoices(run) {
  const id = randomUUID();
  const slug = "gsj-" + id.slice(0, 8);
  const owned = "family_id = '" + id + "' and slug in ('" + slug + "-a','" + slug + "-b')";
  sql(`begin;
    insert into delivery_zones(id,slug,name,active)
      values ('${id}','${slug}','Local QA',true);
    create temporary table sample on commit drop as
      select p.brand_id,p.category_id,p.price_tzs,pm.media_id from products p
      join product_media pm on pm.product_id=p.id and pm.role='primary'
      join brands b on b.id=p.brand_id and b.active
      join categories c on c.id=p.category_id and c.active
      where p.lifecycle='active' and p.storefront_visible order by p.sku limit 1;
    insert into product_families(id,code,slug,brand_id,category_id,name,lifecycle)
      select '${id}',upper('${slug}'),'${slug}',brand_id,category_id,'Local QA','active' from sample;
    insert into products(sku,slug,family_id,brand_id,category_id,display_name,price_tzs,lifecycle,storefront_visible)
      select upper('${slug}-'||k),'${slug}-'||k,'${id}',brand_id,category_id,
        'Local QA '||upper(k),price_tzs,'active',true
      from sample cross join (values ('a'),('b')) v(k);
    insert into product_media(product_id,media_id,role)
      select p.id,s.media_id,'primary' from products p cross join sample s where ${owned};
    commit;`);
  try {
    assert.equal(sql(`select count(*) from product_shelf where ${owned}`), "2");
    await run();
  } finally {
    sql(`begin;
      delete from product_media where product_id in (select id from products where ${owned});
      delete from products where ${owned};
      delete from product_families where id='${id}' and slug='${slug}';
      delete from delivery_zones where id='${id}' and slug='${slug}';
      commit;`);
    assert.equal(sql(`select (select count(*) from products where ${owned}) +
      (select count(*) from delivery_zones where id='${id}') +
      (select count(*) from product_families where id='${id}')`), "0");
    console.log("Removed temporary choices");
  }
}
