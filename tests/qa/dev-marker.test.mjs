// Static regression checks only; no SQL is executed.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const read = p => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const marker = read("supabase/dev-only/00_qa_dev_marker.sql");
const cleanup = read("supabase/dev-only/01_qa_owned_cleanup.sql");

test("marker is owner-installed once, constrained, private and outside migrations", () => {
  assert.match(marker, /begin;[\s\S]*create schema jojo_qa;[\s\S]*commit;/);
  assert.match(marker, /singleton boolean primary key check \(singleton\)/);
  assert.match(marker, /project_ref text not null check \(project_ref = 'dyjhacbbedytcstxxjzl'\)/);
  assert.match(marker, /environment text not null check \(environment = 'development'\)/);
  assert.match(marker, /alter table jojo_qa.installation enable row level security/);
  for (const object of ["schema jojo_qa", "table jojo_qa.installation"]) {
    assert.ok(marker.includes("revoke all on " + object + " from public, anon, authenticated, service_role;"));
  }
  assert.doesNotMatch(marker, /if not exists|on conflict|create policy|create function|\bgrant\b/i);
  assert.doesNotMatch(cleanup, /create schema jojo_qa|create table jojo_qa.installation/);
  for (const file of readdirSync(new URL("../../supabase/migrations/", import.meta.url))) {
    assert.doesNotMatch(read("supabase/migrations/" + file), /jojo_qa\.installation/);
  }
});

test("install and runtime guards both require exactly one correct marker, never GUCs", () => {
  const blocks = [cleanup.split("do $$")[1].split("$$;")[0],
    cleanup.split("create function jojo_qa.assert_dev()")[1].split("$$;")[0]];
  for (const block of blocks) {
    assert.match(block, /if \(select count\(\*\) from jojo_qa.installation\) <> 1/);
    assert.match(block, /or not exists \(select 1 from jojo_qa.installation where singleton/);
    assert.match(block, /project_ref = 'dyjhacbbedytcstxxjzl' and environment = 'development'/);
    assert.match(block, /raise exception 'BLOCKED: qa.development-installation-required'/);
    assert.doesNotMatch(block, /exception when|current_setting/);
  }
  assert.match(blocks[1], /security definer set search_path = ''/);
  assert.match(cleanup, /revoke all on all functions in schema jojo_qa from public, anon, authenticated, service_role/);
  assert.doesNotMatch(marker + cleanup, /jojo_qa_environment|jojo_qa_project_ref|alter database/i);
});

test("operator verification reads markers without mutating or invoking cleanup", () => {
  const verification = read("docs/qa/BE-09/verify-installation.sql");
  assert.match(verification, /begin read only;/);
  assert.match(verification, /count\(\*\) = 1 and coalesce\(bool_and\(singleton/);
  assert.match(verification, /as marker_valid/);
  assert.match(verification, /from jojo_qa.installation/);
  assert.doesNotMatch(verification, /current_setting|\b(insert into|update|delete from|alter table)\b/i);
  assert.match(verification, /rollback;/);
});
