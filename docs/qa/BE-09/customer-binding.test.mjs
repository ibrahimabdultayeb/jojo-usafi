import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const sql=readFileSync(new URL("../../../supabase/dev-only/03_qa_customer_binding.sql",import.meta.url),"utf8");
test("ordinary orders return before development checks; no checkout body is replaced", () => {
  assert.ok(sql.indexOf("return new;") < sql.indexOf("perform jojo_qa.assert_dev()"));
  assert.doesNotMatch(sql,/alter function|create or replace function public.jojo_place/);
  assert.match(sql,/before insert on public.orders/);
});
test("fixture binding checks the actual locked customer and insertion provenance", () => {
  assert.match(sql,/where id = new.customer_id for update/);
  assert.match(sql,/c.notes is distinct from new.customer_note/);
  assert.match(sql,/c.phone_e164 is distinct from new.customer_phone_e164/);
  assert.match(sql,/table_name='customers' and row_id=c.id and marker=r.marker and not deleted/);
  assert.match(sql,/receipt.snapshot->>'phone_e164' is distinct from c.phone_e164/);
  assert.match(sql,/using errcode = 'JQ001'/);
  assert.doesNotMatch(sql,/exception when|on conflict|update public.customers|insert into public.customers/i);
});
test("no old run-marked placement is grandfathered into keyed replay", () => {
  assert.match(sql,/binding.preexisting-fixture-orders/);
  assert.match(sql,/select 1 from public.orders where left\(coalesce\(customer_note,''\),7\) = 'QA-RUN:'/);
});
test("binding guard is private and fixes search_path", () => {
  assert.match(sql,/security definer set search_path = ''/);
  assert.match(sql,/from public, anon, authenticated, service_role/);
});
