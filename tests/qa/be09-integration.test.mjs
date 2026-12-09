import test from "node:test";
import assert from "node:assert/strict";
import { runMutationSession } from "../../scripts/lib/gate-session.mjs";
import { acquireProjectLease } from "../../scripts/lib/project-lease.mjs";
import { backendLeaseLifecycle, inspectLeasePolicies } from "../../scripts/lib/backend-lease.mjs";
import { provisionLeaseBucket } from "../../scripts/lib/provision-lease-bucket.mjs";
import { newFixtureRun } from "../../scripts/lib/run-fixtures.mjs";
import { DEV_PROJECT_REF } from "../../scripts/lib/target-verify.mjs";
const target = { projectRef: DEV_PROJECT_REF, appOrigin: "http://localhost:3003" };
const proof = () => ({ projectRef: DEV_PROJECT_REF, bucket: "qa-mutation-leases", status: "proven", publicPolicies: 0, browserWritePolicies: 0 });
function fake() {
  let body, metadata, version = "v1";
  const calls = [];
  const state = {
    calls, rpcOverride: {}, infoChange: x => x, policy: proof(),
    get held() { return !!body; },
    changeVersion() { version = "replaced"; },
    storage: {
      async getBucket() { calls.push("bucket"); return { data: { id: "qa-mutation-leases", public: false } }; },
      from() { return {
        async upload(path, value, options) {
          calls.push("upload"); assert.equal(options.upsert, false);
          if (body) return { error: {} };
          body = JSON.parse(value); metadata = structuredClone(options.metadata);
          for (const key of ["owner", "runId", "marker", "projectRef"]) assert.equal(body[key], metadata[key]);
          return { data: { path } };
        },
        async download() { return { data: new Blob([JSON.stringify(body)]) }; },
        async info() { return { data: state.infoChange({ id: "object", version, metadata }) }; },
        async remove(paths) { calls.push("remove"); assert.deepEqual(paths, ["project.json"]); body = null; return {}; },
      }; },
    },
    async rpc(name, args) {
      calls.push(name);
      assert.ok(!JSON.stringify(args ?? {}).match(/delete from|begin;|do \$qa_cleanup/i));
      if (state.rpcOverride[name]) return state.rpcOverride[name](args);
      if (name === "qa_inspect_lease_policies") return { data: state.policy };
      if (name === "qa_bind_lease") return { data: { runId: args.p.runId, bound: true } };
      if (name === "qa_end_lease") return { data: { runId: args.p.runId, ended: true } };
      throw new Error("unexpected");
    },
  };
  state.options = { verify: async () => target, readiness: () => {}, client: state };
  return state;
}
test("BE-09 target/policies -> insert-only Storage -> bind -> work -> end -> owner-checked removal", async () => {
  const f = fake(); let saved;
  await runMutationSession("isolated", async session => {
    saved = session;
    assert.equal(session.run.runId, session.binding.runId);
    assert.equal(session.run.marker, session.binding.marker);
    f.calls.push("work");
  }, f.options);
  assert.deepEqual(f.calls, ["qa_inspect_lease_policies", "bucket", "qa_inspect_lease_policies", "upload", "qa_bind_lease", "work", "qa_end_lease", "remove"]);
  assert.equal(f.held, false);
  await assert.rejects(saved.beforeWrite(), /session.missing/);
});
test("bind and end errors, unknown replies and thrown transport failures retain Storage without retry", async () => {
  for (const name of ["qa_bind_lease", "qa_end_lease"]) {
    for (const reply of [undefined, { error: {} }, { data: {} }, { data: { runId: "wrong", bound: true, ended: true } }, "throw"]) {
      const f = fake();
      f.rpcOverride[name] = async () => { if (reply === "throw") throw new Error("ambiguous"); return reply; };
      let writes = 0;
      await assert.rejects(runMutationSession("isolated", async () => { writes++; }, f.options), /lease\.(bind|end)/);
      assert.ok(f.held); assert.equal(f.calls.filter(c => c === name).length, 1);
      assert.ok(!f.calls.includes("remove"));
      if (name === "qa_bind_lease") assert.equal(writes, 0);
    }
  }
});
test("failed work retains both leases; losing object version refuses end/removal", async () => {
  for (const lose of [false, true]) {
    const f = fake();
    await assert.rejects(runMutationSession("isolated", async () => {
      if (lose) f.changeVersion(); else throw new Error("failed setup");
    }, f.options), /failed setup|lease.lost/);
    assert.ok(f.held); assert.ok(!f.calls.includes("qa_end_lease")); assert.ok(!f.calls.includes("remove"));
  }
});
test("missing/changed metadata, missing version or object identity refuse before bind", async () => {
  for (const mutate of [
    x => ({ ...x, metadata: undefined }), x => ({ ...x, metadata: { ...x.metadata, marker: "wrong" } }),
    x => ({ ...x, version: "" }), x => ({ ...x, id: "" }),
  ]) {
    const f = fake(); f.infoChange = mutate;
    await assert.rejects(runMutationSession("isolated", async () => assert.fail(), f.options), /metadata/);
    assert.ok(f.held); assert.ok(!f.calls.includes("qa_bind_lease")); assert.ok(!f.calls.includes("remove"));
  }
});
test("existing Storage object is busy, never adopted or rebound", async () => {
  const f = fake();
  await acquireProjectLease(target, f.storage, { run: newFixtureRun() });
  await assert.rejects(runMutationSession("isolated", async () => assert.fail(), f.options), /lease.busy/);
  assert.ok(f.held); assert.ok(!f.calls.includes("qa_bind_lease"));
});
test("policy adapter requires proven exact target and numeric zeros, before bucket acquisition", async () => {
  for (const change of [
    { projectRef: "wrong" }, { bucket: "wrong" }, { status: "unprovable" },
    { publicPolicies: "0" }, { publicPolicies: "unprovable" }, { browserWritePolicies: 1 },
  ]) {
    const f = fake(); f.policy = { ...proof(), ...change };
    await assert.rejects(runMutationSession("isolated", async () => assert.fail(), f.options), /bucket.policies/);
    assert.ok(!f.calls.includes("upload"));
  }
  await assert.rejects(inspectLeasePolicies({ rpc: async () => ({ error: {} }) }), /policies/);
  await assert.rejects(inspectLeasePolicies({ rpc: async () => { throw new Error(); } }), /unavailable/);
});
test("provisioning checks policies before and after explicit 404 creation, never creates on other errors", async () => {
  for (const status of [401, 403, 500]) {
    const f = fake();
    f.storage.getBucket = async () => ({ error: { statusCode: status } });
    f.storage.createBucket = async () => assert.fail("must not create");
    await assert.rejects(provisionLeaseBucket({ verify: async () => target, clientFactory: () => f }), /bucket.read/);
  }
  const f = fake(); let bucket = false, inspected = 0;
  f.storage.getBucket = async () => bucket ? { data: { id: "qa-mutation-leases", public: false } } : { error: { status: 404 } };
  f.storage.createBucket = async (_, options) => { assert.equal(options.public, false); bucket = true; return {}; };
  f.rpcOverride.qa_inspect_lease_policies = () => ({ data: ++inspected === 1 ? proof() : { ...proof(), status: "unprovable" } });
  await assert.rejects(provisionLeaseBucket({ verify: async () => target, clientFactory: () => f }), /policies/);
  assert.equal(bucket, true); assert.equal(inspected, 2);
});
export { fake, target };
