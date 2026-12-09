import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { leafSmoke } from "../../scripts/lib/leaf-smoke.mjs";
import { runMutationSession } from "../../scripts/lib/gate-session.mjs";
import { BLOCKED_GATES, assertGateReady } from "../../scripts/lib/gate-policy.mjs";
import { createRunJournal } from "../../scripts/lib/run-journal.mjs";
import { DEV_PROJECT_REF } from "../../scripts/lib/target-verify.mjs";
const roots = [];
after(() => { for (const root of roots) rmSync(root, { recursive: true, force: true }); });
// Deliberately invalid, isolated fake only; NOT a reserved/approved live phone.
const customerValues = run => ({
  full_name: "QA FAKE ONLY",
  phone_e164: "FAKE-NOT-A-PHONE:" + run.runId,
  marketing_opt_in: false,
});
function fake(mode = "") {
  const root = mkdtempSync(join(tmpdir(), "qa-leaf-")); roots.push(root);
  const calls = [], lines = [], rows = new Map();
  let body, metadata, journal, dbHeld = false, ended = false;
  const assertWorking = () => assert.equal(ended, false, "no work after end");
  const client = {
    storage: {
      async getBucket() { calls.push("bucket"); return { data: { id: "qa-mutation-leases", public: false } }; },
      from(bucket) {
        assert.equal(bucket, "qa-mutation-leases");
        return {
          async upload(path, value, options) {
            assertWorking(); assert.equal(path, "project.json"); assert.equal(options.upsert, false);
            assert.equal(body, undefined); body = JSON.parse(value); metadata = structuredClone(options.metadata);
            for (const key of ["runId", "marker", "owner", "projectRef"]) assert.equal(body[key], metadata[key]);
            calls.push("upload"); return { data: { path } };
          },
          async download() {
            calls.push("owner-check"); return { data: new Blob([JSON.stringify(body)]) };
          },
          async info() {
            calls.push("identity-check");
            return { data: { id: ended && mode === "object-id" ? "replaced" : "object",
              version: ended && mode === "version" ? "changed" : "v1",
              metadata: ended && mode === "owner" ? { ...metadata, owner: randomUUID() } : metadata } };
          },
          async remove(paths) {
            assert.equal(ended, true); assert.deepEqual(paths, ["project.json"]);
            calls.push("remove"); body = undefined; return {};
          },
        };
      },
    },
    from(table) {
      assertWorking(); assert.ok(["delivery_zones", "customers"].includes(table));
      return {
        insert(row) {
          assertWorking(); calls.push("insert:" + table);
          assert.equal(rows.has(row.id), false); rows.set(row.id, structuredClone(row));
          if (table === "delivery_zones") assert.equal(row.active, false);
          return { select(columns) { assert.equal(columns, "*"); return { async single() {
            if (mode === "insert-throw") throw new Error("private error");
            if (mode === "insert-unknown") return {};
            if (mode === "insert-id") return { data: { ...row, id: randomUUID() } };
            if (mode === "insert-marker") return { data: { ...row, notes: "wrong" } };
            return { data: structuredClone(row) };
          } }; } };
        },
        select(columns) {
          assert.equal(columns, "id,notes");
          return { eq(column, id) {
            assert.equal(column, "id"); assert.ok(rows.has(id));
            return { async single() {
              calls.push("reread:" + table);
              if (mode === "read-throw") throw new Error("private error");
              if (mode === "read-error") return { error: {} };
              if (mode === "read-unknown") return undefined;
              const row = rows.get(id);
              return { data: { id: mode === "read-id" ? randomUUID() : id,
                notes: mode === "marker" ? "wrong" : row.notes } };
            } };
          } };
        },
      };
    },
    async rpc(name, args) {
      calls.push(name);
      assert.doesNotMatch(JSON.stringify(args ?? {}), /delete from|begin;|do \$qa_cleanup/i);
      if (name === "qa_inspect_lease_policies") return { data: {
        projectRef: DEV_PROJECT_REF, bucket: "qa-mutation-leases",
        status: "proven", publicPolicies: 0, browserWritePolicies: 0,
      } };
      if (name === "qa_bind_lease") { dbHeld = true; return { data: { runId: args.p.runId, bound: true } }; }
      if (name === "qa_owned_cleanup") {
        assertWorking();
        assert.equal(args.p.receipts.length, 2);
        assert.deepEqual(args.p.receipts.map(r => r.table), ["delivery_zones", "customers"]);
        for (const receipt of args.p.receipts) {
          assert.equal(receipt.confirmed, true);
          assert.equal(rows.get(receipt.id).notes, receipt.marker);
        }
        if (mode === "dependency") return { error: { message: "unexpected FK dependency" } };
        if (mode === "cleanup-throw") throw new Error("ambiguous transport");
        if (mode === "cleanup-unknown") return undefined;
        const deleted = args.p.receipts.map(r => ({ table: r.table, id: r.id, count: 1 }));
        const result = { projectRef: args.p.projectRef, runId: args.p.runId, count: 2, deleted };
        if (mode === "partial") result.deleted.pop();
        if (mode === "count") result.count = 1;
        if (mode === "row-count") result.deleted[0].count = "1";
        if (mode === "foreign") result.deleted[0].id = randomUUID();
        if (mode === "duplicate") result.deleted[1] = result.deleted[0];
        if (mode === "extra") result.deleted.push({ table: "inventory", id: randomUUID(), count: 1 });
        if (mode === "run") result.runId = randomUUID();
        if (mode === "project") result.projectRef = "wrong";
        if (!mode || ["end", "version", "object-id", "owner"].includes(mode)) rows.clear();
        return { data: result };
      }
      if (name === "qa_end_lease") {
        assert.equal(journal.inventory.length, 0);
        if (mode === "end") return {};
        ended = true; dbHeld = false; return { data: { runId: args.p.runId, ended: true } };
      }
      assert.fail("unexpected RPC");
    },
  };
  return {
    calls, lines, rows, get held() { return !!body; }, get dbHeld() { return dbHeld; },
    get journal() { return journal; },
    options: {
      client, verify: async () => ({ projectRef: DEV_PROJECT_REF, appOrigin: "http://localhost:3003" }),
      readiness: () => {}, report: line => lines.push(line),
      journalFactory: (run, target) => { journal = createRunJournal(run, target, { root }); return journal; },
    },
  };
}
test("QA-01f remains BLOCKED before journal, policies, Storage and adapter work", async () => {
  assert.ok(Object.hasOwn(BLOCKED_GATES, "qa:leaf-smoke"));
  const f = fake();
  await assert.rejects(runMutationSession("qa:leaf-smoke", () => assert.fail("work"),
    { ...f.options, readiness: assertGateReady }), /BLOCKED/);
  assert.deepEqual(f.calls, []); assert.deepEqual(f.lines, []); assert.equal(f.journal, undefined);
});
test("one-line registration changes only leaf readiness (in-memory source, never disk)", async () => {
  const source = readFileSync(new URL("../../scripts/lib/gate-policy.mjs", import.meta.url), "utf8");
  const lines = source.split("\n");
  const entry = lines.filter(l => /^  "qa:leaf-smoke":/.test(l));
  assert.equal(entry.length, 1);
  const candidate = lines.filter(l => l !== entry[0]).join("\n");
  const policy = await import("data:text/javascript," + encodeURIComponent(candidate));
  assert.doesNotThrow(() => policy.assertGateReady("qa:leaf-smoke"));
  for (const gate of [...Object.keys(BLOCKED_GATES).filter(n => n !== "qa:leaf-smoke"), "unknown", "toString"]) {
    assert.throws(() => policy.assertGateReady(gate), /BLOCKED/);
  }
});
test("unresolved live phone contract refuses before any fixture insert even with readiness bypassed", async () => {
  const f = fake();
  await assert.rejects(runMutationSession("qa:leaf-smoke", leafSmoke, f.options), /test-phone-contract-unresolved/);
  assert.equal(f.rows.size, 0); assert.ok(f.held && f.dbHeld);
  assert.ok(!f.calls.includes("qa_owned_cleanup")); assert.ok(!f.calls.includes("qa_end_lease"));
});
test("fake-only leaf success proves exact lifecycle and checked Storage removal", async () => {
  const f = fake();
  await runMutationSession("qa:leaf-smoke", s => leafSmoke(s, { customerValues }), f.options);
  assert.deepEqual(f.calls.filter(x => !["owner-check", "identity-check"].includes(x)), [
    "qa_inspect_lease_policies", "bucket", "qa_inspect_lease_policies", "upload", "qa_bind_lease",
    "insert:delivery_zones", "reread:delivery_zones", "insert:customers", "reread:customers",
    "qa_owned_cleanup", "qa_end_lease", "remove",
  ]);
  assert.deepEqual(f.calls.slice(-4), ["qa_end_lease", "owner-check", "identity-check", "remove"]);
  assert.deepEqual(f.lines, [
    "leaf: manifest created",
    "leaf: policy/private-bucket checks verified",
    "leaf: insert-only Storage body/metadata verified",
    "leaf: bind verified",
    "leaf: delivery_zones exact insert receipt confirmed",
    "leaf: delivery_zones exact ID/marker reread verified",
    "leaf: customers exact insert receipt confirmed",
    "leaf: customers exact ID/marker reread verified",
    "leaf: cleanup exact set/count verified (2)",
    "leaf: inventory empty",
    "leaf: end verified",
    "leaf: owner/ID/version-checked Storage removal verified",
  ]);
  assert.equal(f.rows.size, 0); assert.deepEqual(f.journal.inventory, []);
  assert.equal(f.held, false); assert.equal(f.dbHeld, false);
});
for (const mode of [
  "insert-throw", "insert-unknown", "insert-id", "insert-marker",
  "read-throw", "read-error", "read-unknown", "read-id", "marker",
  "dependency", "cleanup-throw", "cleanup-unknown", "partial", "count", "row-count",
  "foreign", "duplicate", "extra", "run", "project",
]) {
  test("leaf deviation stops without retry and retains both leases: " + mode, async () => {
    const f = fake(mode);
    await assert.rejects(runMutationSession("qa:leaf-smoke", async s => {
      await assert.rejects(leafSmoke(s, { customerValues }), /BLOCKED/);
      await assert.rejects(leafSmoke(s, { customerValues }), /BLOCKED/);
      // Swallowing an error still cannot end or release.
    }, f.options), /BLOCKED/);
    assert.ok(f.held && f.dbHeld); assert.ok(!f.calls.includes("remove"));
    assert.ok(f.calls.filter(c => c === "qa_owned_cleanup").length <= 1);
    for (const table of ["delivery_zones", "customers"]) assert.ok(f.calls.filter(c => c === "insert:" + table).length <= 1);
    assert.ok(!f.lines.includes("leaf: end verified"));
  });
}
for (const mode of ["version", "object-id", "owner"]) {
  test("ownership change after verified end keeps Storage without removal: " + mode, async () => {
    const f = fake(mode);
    await assert.rejects(runMutationSession("qa:leaf-smoke", s => leafSmoke(s, { customerValues }), f.options), /lease/);
    assert.ok(f.held); assert.equal(f.dbHeld, false);
    assert.ok(!f.calls.includes("remove")); assert.ok(!f.lines.includes("leaf: owner/ID/version-checked Storage removal verified"));
  });
}

test("ambiguous end is attempted once and keeps both leases", async () => {
  const f = fake("end");
  await assert.rejects(runMutationSession("qa:leaf-smoke", s => leafSmoke(s, { customerValues }), f.options), /end-unconfirmed/);
  assert.ok(f.held && f.dbHeld);
  assert.equal(f.calls.filter(c => c === "qa_end_lease").length, 1);
  assert.ok(!f.calls.includes("remove"));
});
