import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { acquireProjectLease, LEASE_BUCKET, LEASE_OBJECT } from "../../scripts/lib/project-lease.mjs";
import { runMutationSession, assertMutationSession } from "../../scripts/lib/gate-session.mjs";
import { ownedFixtures } from "../../scripts/lib/run-fixtures.mjs";
import { DEV_PROJECT_REF } from "../../scripts/lib/target-verify.mjs";

const target = { projectRef: DEV_PROJECT_REF, appOrigin: "http://localhost:3003" };
function fakeStorage() {
  let object = null;
  let failRemove = false;
  let metadata;
  const calls = [];
  return {
    calls,
    set failRemove(value) { failRemove = value; },
    get record() { return object && JSON.parse(object); },
    replace(record) { object = JSON.stringify(record); },
    from(bucket) {
      assert.equal(bucket, LEASE_BUCKET);
      return {
        async upload(path, body, options) {
          assert.equal(path, LEASE_OBJECT);
          assert.equal(options.upsert, false);
          calls.push("upload");
          if (object) return { error: { statusCode: "400" } };
          metadata = structuredClone(options.metadata);
          object = body;
          return { data: { path }, error: null };
        },
        async info() { return { data: { id: "fake-object", version: "1", metadata } }; },
        async download(path) {
          assert.equal(path, LEASE_OBJECT);
          calls.push("download");
          return object ? { data: new Blob([object]), error: null } : { error: {} };
        },
        async remove(paths) {
          assert.deepEqual(paths, [LEASE_OBJECT]);
          calls.push("remove");
          if (failRemove) return { error: {} };
          object = null;
          return { error: null };
        },
      };
    },
  };
}
const options = storage => ({
  verify: async () => target, readiness: () => {}, journalFactory: () => ({ record() {}, assertComplete() {} }), lifecycle: { policies: async () => {}, bind: async () => {}, end: async () => {} }, storage,
});

test("remote project lease excludes independent clients; no local path controls the key", async () => {
  const storage = fakeStorage();
  const results = await Promise.allSettled([
    acquireProjectLease(target, storage), acquireProjectLease(target, storage),
  ]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  const winner = results.find(r => r.status === "fulfilled").value;
  assert.match(results.find(r => r.status === "rejected").reason.message, /lease.busy/);
  await winner.release();
  const next = await acquireProjectLease(target, storage);
  await next.release();
});
test("stale remote object is reported, never stolen or overwritten", async () => {
  const storage = fakeStorage();
  storage.replace({ owner: "old", startedAt: 0, ...target });
  await assert.rejects(acquireProjectLease(target, storage, { now: () => 7200000 }), /lease.stale/);
  assert.equal(storage.record.owner, "old");
  assert.equal(storage.calls.filter(x => x === "remove").length, 0);
});
test("lost ownership and failed release never report successful cleanup", async () => {
  const storage = fakeStorage();
  const lease = await acquireProjectLease(target, storage);
  storage.replace({ ...storage.record, owner: "changed" });
  await assert.rejects(lease.release(), /lease.lost/);
  assert.equal(storage.record.owner, "changed");
  const other = fakeStorage();
  const lease2 = await acquireProjectLease(target, other);
  other.failRemove = true;
  await assert.rejects(lease2.release(), /lease.release-failed/);
  assert.ok(other.record);
});
test("wrong target or account aborts before even the lease write", async () => {
  for (const field of ["verify", "verifyAccounts"]) {
    const storage = fakeStorage();
    let work = 0;
    await assert.rejects(runMutationSession("fake", async () => { work++; }, {
      ...options(storage), [field]: async () => { throw new Error("BLOCKED: wrong " + field); },
    }), /BLOCKED/);
    assert.equal(storage.calls.length, 0);
    assert.equal(work, 0);
  }
});
test("unready gates do not acquire a lease or run an adapter", async () => {
  const storage = fakeStorage();
  await assert.rejects(runMutationSession("verify:website", async () => assert.fail(), {
    verify: async () => target, storage,
  }), /singleton settings/);
  assert.equal(storage.calls.length, 0);
});
test("missing/expired session and changing targets prevent fixture writes", async () => {
  assert.throws(() => assertMutationSession({ target }), /session.missing/);
  const storage = fakeStorage();
  let saved;
  await runMutationSession("fake", async session => { saved = session; }, options(storage));
  assert.throws(() => assertMutationSession(saved), /session.missing/);
  let requests = 0;
  let writes = 0;
  await assert.rejects(runMutationSession("fake", async () => { writes++; }, {
    ...options(storage), verify: async () => ++requests === 1 ? target : { ...target, appOrigin: "https://wrong.invalid" },
  }), /target-changed/);
  assert.equal(writes, 0);
  assert.ok(storage.record, "uncertain runs retain the lease");
});
function rowsAdapter(rows, { failDelete = false, collision = false } = {}) {
  return {
    async insert(table, row) {
      if (collision) return { error: { code: "23505" } };
      rows.set(table + ":" + row.id, { ...row });
      return { data: { ...row }, error: null };
    },
    async deleteExact({ table, id, column, marker }) {
      const key = table + ":" + id;
      const row = rows.get(key);
      if (failDelete || !row || row[column] !== marker) return { count: 0, error: null };
      rows.delete(key);
      return { count: 1, error: null };
    },
  };
}
test("run creates labelled SKU/customer/order and cleanup preserves unrelated concurrent edits", async () => {
  const storage = fakeStorage();
  const rows = new Map([["products:real", { id: "real", sku: "BUSINESS", on_hand: 4 }]]);
  await runMutationSession("fake", async session => {
    const fixtures = ownedFixtures(session, rowsAdapter(rows));
    const product = await fixtures.create("products", { on_hand: 10 });
    const customer = await fixtures.create("customers", { phone_e164: "+255700000001" });
    const order = await fixtures.create("orders", { customer_id: customer.id, product_id: product.id });
    assert.match(product.sku, /^ZZ[A-F0-9]{32}-P1$/);
    assert.equal(customer.notes, fixtures.run.marker);
    assert.equal(order.customer_note, fixtures.run.marker);
    // An unrelated update happens after fixtures exist.
    rows.get("products:real").on_hand = 99;
    // A different customer shares a phone shape/value: it is not cleanup ownership.
    rows.set("customers:real", { id: "real", phone_e164: customer.phone_e164, notes: "business" });
    await fixtures.cleanup();
    assert.equal(rows.size, 2);
    assert.equal(rows.get("products:real").on_hand, 99);
    assert.ok(rows.has("customers:real"));
  }, options(storage));
  assert.equal(storage.record, null);
});
test("collision never adopts existing rows; cleanup failures retain the shared lease", async () => {
  const storage = fakeStorage();
  const rows = new Map();
  await assert.rejects(runMutationSession("fake", async session => {
    const fixtures = ownedFixtures(session, rowsAdapter(rows, { collision: true }));
    await fixtures.create("customers", {});
  }, options(storage)), /insert-refused/);
  assert.equal(rows.size, 0);
  assert.ok(storage.record);
  const other = fakeStorage();
  await assert.rejects(runMutationSession("fake", async session => {
    const fixtures = ownedFixtures(session, rowsAdapter(rows, { failDelete: true }));
    await fixtures.create("customers", {});
    await fixtures.cleanup();
  }, options(other)), /cleanup-unconfirmed/);
  assert.ok(other.record);
  assert.equal(rows.size, 1);
});
test("ambiguous insert cannot become successful cleanup", async () => {
  const storage = fakeStorage();
  await assert.rejects(runMutationSession("fake", async session => {
    const fixtures = ownedFixtures(session, {
      insert: async () => { throw new Error("timeout after possible commit"); },
      deleteExact: async () => assert.fail("must not guess what was inserted"),
    });
    await assert.rejects(fixtures.create("products", {}), /insert-ambiguous/);
    await fixtures.cleanup();
  }, options(storage)), /recovery-required/);
  assert.ok(storage.record);
});
test("every mutating script entry is guarded, and legacy phone teardown/restoration is absent", () => {
  const stubs = [
    "verify-cache-invalidation", "verify-deployed-website", "verify-deployed-commerce",
    "verify-password-link", "qa-staff", "seed-dev-orders", "seed-dev-zones",
  ];
  for (const name of stubs) {
    const source = readFileSync(new URL("../../scripts/" + name + ".mjs", import.meta.url), "utf8");
    assert.match(source, /await runGate\(/);
    assert.doesNotMatch(source, /\.update\(|\.upsert\(|delete from|STOCK_BEFORE|updateUserById/);
  }
  for (const name of ["qa-screenshots", "qa-deployed", "import-catalogue", "claim-first-owner"]) {
    const source = readFileSync(new URL("../../scripts/" + name + ".mjs", import.meta.url), "utf8");
    assert.match(source, /await refuseLegacyGate\(/);
  }
  const sql = readFileSync(new URL("../db/teardown.sql.tmpl", import.meta.url), "utf8");
  assert.doesNotMatch(sql, /delete\s+from|disable\s+trigger|__PHONE__/i);
  assert.match(sql, /raise exception 'BLOCKED/);
  const setup = readFileSync(new URL("../db/global-setup.ts", import.meta.url), "utf8");
  assert.match(setup, /runMutationSession\("test:db"/);
  assert.doesNotMatch(setup, /spawnSync|deleteUser|runSqlTeardown/);
});
