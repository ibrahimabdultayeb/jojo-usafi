import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const sql=readFileSync(new URL("../../../supabase/dev-only/02_qa_storage_policy_inspector.sql",import.meta.url),"utf8");
test("inspector covers both Storage policy catalogues and inherited browser roles", () => {
  assert.match(sql,/c\.relname in \('objects','buckets'\)/);
  assert.match(sql,/pg_catalog\.pg_policy/);
  assert.match(sql,/pg_has_role\('anon',role_id,'USAGE'\)/);
  assert.match(sql,/pg_has_role\('authenticated',role_id,'USAGE'\)/);
  assert.match(sql,/0::oid = any\(policy.polroles\)/);
  assert.match(sql,/rolsuper or rolbypassrls/);
});
test("broad or unprovable policies never turn into false zero evidence", () => {
  assert.match(sql,/policy.polcmd in \('\*','a','w','d'\)/);
  assert.match(sql,/then to_jsonb\('unprovable'::text\)/);
  assert.doesNotMatch(sql,/polqual.*like|qual.*bucket_id|execute\s+format/i);
  assert.match(sql,/c\.relrowsecurity/);
  assert.match(sql,/pg_has_role\('anon',c.relowner,'USAGE'\)/);
});
test("inspector is service-only, pinned, stable and does not mutate rows", () => {
  const body=sql.split("as $$")[1].split("$$;")[0];
  assert.match(sql,/stable security definer set search_path = ''/);
  assert.match(body,/perform jojo_qa.assert_dev\(\)/);
  assert.doesNotMatch(body,/\b(insert into|update|delete from|truncate|execute|create table)\b/i);
  assert.match(sql,/revoke all on function public.qa_inspect_lease_policies\(\) from public, anon, authenticated/);
  assert.match(sql,/grant execute on function public.qa_inspect_lease_policies\(\) to service_role/);
});
