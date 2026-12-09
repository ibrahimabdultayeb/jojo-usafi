// Offline grammar/contract checks; no PostgreSQL execution or live catalogue calls.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectLeasePolicies } from "../../scripts/lib/backend-lease.mjs";
const sql = readFileSync(new URL("../../supabase/dev-only/04_qa_inspector_bucket_scoping.sql", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const pattern = name => new RegExp(sql.match(new RegExp(name + " constant text := '((?:[^']|'')*)';"))[1].replaceAll("''", "'"));
const patterns = [pattern("simple_pattern"), pattern("conjunction_pattern")];
const guard = "(bucket_id = ANY (ARRAY['product-media'::text, 'brand-media'::text, 'site-content'::text]))";
const managers = "(" + guard + " AND ( SELECT jojo_manages_catalogue() AS jojo_manages_catalogue))";
const owner = "(" + guard + " AND ( SELECT jojo_is_owner() AS jojo_is_owner))";
const live = [
  { cmd: "w", using: managers, check: managers },
  { cmd: "a", using: null, check: managers },
  { cmd: "d", using: owner, check: null },
  { cmd: "r", using: guard, check: null },
];
// Exercise the SQL's exact anchored patterns in JS (portable subset), with a
// model of its command/null/permissive contract. This is not a SQL runtime test.
function excluded({ cmd, using: u, check: c, permissive = true, table = "objects" }) {
  const shape = cmd === "w" ? u != null && c != null :
    cmd === "a" ? u == null && c != null :
      ["r", "d"].includes(cmd) && u != null && c == null;
  return permissive && table === "objects" && shape &&
    [u, c].filter(x => x != null).every(raw => {
      const expression = raw.replace(/\s+/g, " ").trim();
      return patterns.some(p => p.test(expression)) &&
        ![...expression.matchAll(/'([A-Za-z0-9_-]+)'::text/g)].some(m => m[1] === "qa-mutation-leases");
    });
}
test("all four supplied live expressions exclude the lease bucket", () => {
  for (const p of live) assert.equal(excluded(p), true);
  assert.equal(excluded({ ...live[0], using: managers.replace("SELECT jojo_", "SELECT public.jojo_") }), true);
  assert.equal(excluded({ ...live[3], using: "(bucket_id = 'product-media'::text)" }), true);
});
test("OR, lease literals, nonliteral guards and unknown tails cannot prove exclusion", () => {
  for (const using of [
    "(" + guard + " OR true)", "(" + managers + " OR true)",
    guard.replace("product-media", "qa-mutation-leases"),
    guard.replace("= ANY", "LIKE ANY"),
    "(bucket_id like 'product-%'::text)",
    "(bucket_id = ANY (ARRAY[current_setting('bucket')]))",
    "(bucket_id = ANY (SELECT bucket_id FROM storage.objects))",
    "(lower(bucket_id) = 'product-media'::text)",
    "(bucket_id = 'product-media'::varchar)",
    "(bucket_id = 'qa-mutation-leases'::text)",
    guard.replace("'product-media'::text", "'qa-mutation-leases'::text || ''::text"),
    "(" + guard + " AND (SELECT true))", guard + " OR true",
    "(true AND " + guard + ")",
    "(bucket_id = 'product''media'::text)", "",
  ]) assert.equal(excluded({ ...live[3], using }), false, using);
});
test("missing, unexpected, restrictive and mixed clauses stay unprovable", () => {
  for (const p of [
    { ...live[3], using: null }, { ...live[1], check: null },
    { ...live[0], check: null }, { ...live[0], using: null },
    { ...live[1], using: guard }, { ...live[3], check: guard },
    { ...live[0], check: "(true)" }, { ...live[0], using: "(true)" },
    { ...live[3], permissive: false }, { ...live[3], table: "buckets" },
    { ...live[0], cmd: "*" },
  ]) assert.equal(excluded(p), false, JSON.stringify(p));
});
test("upgrade preserves definer, owner, guards and grants without policy mutations", () => {
  assert.match(sql, /pg_get_userbyid\(p.proowner\)=current_user/);
  assert.match(sql, /create or replace function public.qa_inspect_lease_policies\(\) returns jsonb/);
  assert.match(sql, /stable security definer set search_path = ''/);
  assert.match(sql, /perform jojo_qa.assert_dev\(\)/);
  assert.match(sql, /c.relname in \('objects','buckets'\)/);
  assert.match(sql, /rolsuper or rolbypassrls/);
  assert.match(sql, /pg_has_role\('anon',role_id,'USAGE'\)/);
  assert.match(sql, /pg_has_role\('authenticated',role_id,'USAGE'\)/);
  assert.match(sql, /excluded := policy.polpermissive and policy.relname='objects'/);
  assert.match(sql, /foreach expression in array array\[policy.using_expr,policy.check_expr\]/);
  assert.match(sql, /if not excluded then unprovable := true/);
  assert.equal((sql.match(/else to_jsonb\(0\) end/g) ?? []).length, 2);
  assert.match(sql, /'candidatePublicPolicies',public_count,'candidateBrowserWritePolicies',write_count/);
  assert.match(sql, /'result',case when excluded then 'excluded' else 'unprovable' end/);
  assert.match(sql, /revoke all on function public.qa_inspect_lease_policies\(\) from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public.qa_inspect_lease_policies\(\) to service_role/);
  assert.doesNotMatch(sql, /\b(create|alter|drop) policy\b|\b(insert into|delete from|update) storage\.|\bexecute\b(?! on)/i);
});
test("existing adapter accepts proven zeros with excluded candidates, refuses unknown or nonzero", async () => {
  const data = { projectRef: "dyjhacbbedytcstxxjzl", bucket: "qa-mutation-leases",
    publicPolicies: 0, browserWritePolicies: 0, status: "proven",
    candidatePublicPolicies: 1, candidateBrowserWritePolicies: 3 };
  assert.equal(await inspectLeasePolicies({ rpc: async () => ({ data }) }), data);
  for (const change of [{ status: "unprovable" }, { publicPolicies: "unprovable" },
    { browserWritePolicies: 1 }, { publicPolicies: "0" }]) {
    await assert.rejects(inspectLeasePolicies({ rpc: async () => ({ data: { ...data, ...change } }) }), /BLOCKED/);
  }
});

test("owner guard has intact DO delimiters and every nullable command shape is explicit", () => {
  assert.match(sql, /do \$\$\nbegin[\s\S]*?end;\n\$\$;/);
  assert.doesNotMatch(sql, /^do \$$|^\$;$/m);
  for (const clause of [
    "when 'r' then policy.using_expr is not null and policy.check_expr is null",
    "when 'a' then policy.using_expr is null and policy.check_expr is not null",
    "when 'w' then policy.using_expr is not null and policy.check_expr is not null",
    "when 'd' then policy.using_expr is not null and policy.check_expr is null",
  ]) assert.ok(sql.includes(clause), clause);
});
