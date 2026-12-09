import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { runMutationSession } from "../../scripts/lib/gate-session.mjs";
import { concreteFixtures, withFixtureSetup } from "../../scripts/lib/concrete-fixtures.mjs";
import { serviceClientFor } from "../../scripts/lib/service-client.mjs";
import { provisionLeaseBucket } from "../../scripts/lib/provision-lease-bucket.mjs";
import { serveWorkerSession, workerFetch } from "../../scripts/lib/worker-session.mjs";
import { DEV_PROJECT_REF, verifyConfiguredTarget } from "../../scripts/lib/target-verify.mjs";

const target = { projectRef: DEV_PROJECT_REF, appOrigin: "http://localhost:3003" };
function harness() {
  let held = false, acquired = 0, released = 0;
  return {
    get held() { return held; }, get acquired() { return acquired; }, get released() { return released; },
    options: { verify: async () => target, readiness: () => {}, acquire: async () => {
      if (held) throw new Error("BLOCKED: lease.busy");
      held = true; acquired++;
      return { assertOwned: async () => { assert.ok(held); }, release: async () => { held = false; released++; } };
    } },
  };
}
function fakeClient() {
  const rows = new Map();
  const users = new Map();
  const calls = [];
  let uncertain = false;
  const client = {
    rows, calls, users,
    set uncertain(value) { uncertain = value; },
    from(table) {
      let inserted, single = false;
      const filters = [];
      const query = {
        insert(row) { inserted = row; return query; },
        select() { return query; }, eq(key, value) { filters.push([key, value]); return query; },
        single() { single = true; return query; },
        then(resolve, reject) {
          return Promise.resolve().then(() => {
            if (inserted) {
              calls.push({ table, inserted });
              rows.set(table + ":" + inserted.id, { ...inserted });
              if (uncertain) throw new Error("lost response");
              return { data: { ...inserted }, error: null };
            }
            const found = [...rows.entries()].filter(([key, row]) => key.startsWith(table + ":") && filters.every(([k, v]) => row[k] === v)).map(([, row]) => ({ ...row }));
            return { data: single ? found[0] : found, error: null };
          }).then(resolve, reject);
        },
      };
      return query;
    },
    async rpc(name, values) {
      assert.equal(name, "jojo_place_order");
      calls.push({ name, values });
      const id = randomUUID();
      const customer = [...rows.entries()].find(([key, row]) => key.startsWith("customers:") && row.phone_e164 === values.p_customer_phone_e164)[1];
      rows.set("orders:" + id, { id, customer_id: customer.id, customer_note: values.p_customer_note });
      for (const table of ["order_items", "order_events", "inventory_movements"]) {
        const childId = randomUUID(); rows.set(table + ":" + childId, { id: childId, order_id: id });
      }
      return { data: { order_id: id }, error: null };
    },
    auth: { admin: {
      async createUser(input) { const user = { id: randomUUID(), email: input.email, app_metadata: input.app_metadata }; users.set(user.id, user); calls.push({ auth: "create" }); return { data: { user } }; },
      async getUserById(id) { return users.has(id) ? { data: { user: users.get(id) } } : { data: { user: null }, error: { status: 404 } }; },
      async deleteUser(id) { calls.push({ auth: "delete", id }); users.delete(id); return { error: null }; },
    } },
  };
  return client;
}
const cleanupFake = client => async (run, receipts) => {
  for (const row of receipts) assert.equal(client.rows.get(row.table + ":" + row.id)?.[row.column], row.marker);
  for (const row of receipts) client.rows.delete(row.table + ":" + row.id);
};
test("service credential absence and wrong project fail before client construction", () => {
  let constructed = 0;
  const factory = () => { constructed++; };
  assert.throws(() => serviceClientFor(target, { NEXT_PUBLIC_SUPABASE_URL: "https://" + DEV_PROJECT_REF + ".supabase.co" }, factory), /credentials.service/);
  assert.throws(() => serviceClientFor({ ...target, projectRef: "wrong" }, {}, factory), /target.api/);
  assert.equal(constructed, 0);
});
test("concrete PostgREST creates insert-only receipts; orders use placement RPC and owned dependencies", async () => {
  const h = harness(), client = fakeClient();
  await runMutationSession("fake", async session => {
    const f = concreteFixtures(session, { client, cleanup: cleanupFake(client) });
    await assert.rejects(f.placeOrder({ p_items: [] }), /dependencies/);
    assert.equal(client.calls.length, 0);
    const product = await f.create("products", { name: "isolated" });
    const customer = await f.create("customers", { phone_e164: "+255700000001" });
    const zone = await f.create("delivery_zones", { slug: "isolated" });
    const order = await f.placeOrder({ p_customer_phone_e164: customer.phone_e164, p_zone_slug: zone.slug, p_items: [{ sku: product.sku, quantity: 1 }] });
    assert.equal(order.customer_note, f.run.marker);
    assert.equal(f.receipts.length, 4);
    const children = await f.childReceipts(order.id);
    assert.equal(children.length, 3);
    assert.ok(children.every(row => row.orderId === order.id));
    await assert.rejects(f.childReceipts(randomUUID()), /child.parent/);
    assert.equal(client.calls.filter(call => call.name).length, 1);
    // This test does not claim ledger cleanup; fake children have no SQL triggers.
  }, h.options);
});
test("setup failure cleans only confirmed owned IDs, preserves concurrent updates and retains lease", async () => {
  const h = harness(), client = fakeClient();
  client.rows.set("products:business", { id: "business", sku: "BUSINESS", price: 5 });
  await assert.rejects(runMutationSession("fake", async session => {
    const f = concreteFixtures(session, { client, cleanup: cleanupFake(client) });
    await withFixtureSetup(f, async () => {
      await f.create("customers", { phone_e164: "+255700000001" });
      client.rows.get("products:business").price = 99;
      throw new Error("setup failed");
    });
  }, h.options), /setup failed/);
  assert.equal(client.rows.size, 1);
  assert.equal(client.rows.get("products:business").price, 99);
  assert.ok(h.held);
  assert.equal(h.released, 0);
});
test("ambiguous insert refuses cleanup and retains lease; proposed SQL RPC cannot execute", async () => {
  const h = harness(), client = fakeClient();
  await assert.rejects(runMutationSession("fake", async session => {
    const f = concreteFixtures(session, { client });
    await f.create("products", {});
    await assert.rejects(f.cleanup(), /cleanup.backend-rpc-required/);
    client.uncertain = true;
    await assert.rejects(f.create("customers", {}), /ambiguous/);
    await f.cleanup();
  }, h.options), /recovery-required/);
  assert.ok(h.held);
});
test("run-created Auth identities cannot become Owner or delete an unowned or changed identity", async () => {
  const h = harness(), client = fakeClient();
  await runMutationSession("fake", async session => {
    const f = concreteFixtures(session, { client });
    await assert.rejects(f.createAuth("owner"), /auth.role/);
    for (const role of ["manager", "order_staff"]) {
      const user = await f.createAuth(role);
      assert.equal(client.users.get(user.id).app_metadata.qa_fixture, true);
      await assert.rejects(f.deleteAuth(randomUUID()), /not-owned/);
      client.users.get(user.id).app_metadata.qa_fixture = false;
      await assert.rejects(f.deleteAuth(user.id), /auth.changed/);
      client.users.get(user.id).app_metadata.qa_fixture = true;
      await f.deleteAuth(user.id);
    }
    assert.equal(client.users.size, 0);
  }, h.options);
});
test("private bucket provisioning is idempotent and rejects wrong target and unsafe/uninspectable policies before writes", async () => {
  let bucket = null, writes = 0;
  const storage = {
    getBucket: async () => bucket ? { data: bucket } : { error: { statusCode: "404" } },
    createBucket: async (id, options) => { writes++; bucket = { id, ...options }; return {}; },
  };
  const options = {
    verify: async () => target, clientFactory: () => ({ storage }),
    inspectPolicies: async (_, name) => ({ projectRef: DEV_PROJECT_REF, bucket: name, publicPolicies: 0, browserWritePolicies: 0 }),
  };
  await assert.rejects(provisionLeaseBucket({ ...options, verify: async () => ({ projectRef: "wrong" }) }), /bucket.target/);
  await assert.rejects(provisionLeaseBucket({ ...options, inspectPolicies: undefined }), /policy-inspector-unavailable/);
  await assert.rejects(provisionLeaseBucket({ ...options, inspectPolicies: async () => ({ publicPolicies: 1 }) }), /bucket.policies/);
  assert.equal(writes, 0);
  await provisionLeaseBucket(options);
  await provisionLeaseBucket(options);
  assert.equal(writes, 1);
  bucket.public = true;
  await assert.rejects(provisionLeaseBucket(options), /not-private/);
});
test("HTTP attestation needs no CLI file; CLI opt-in missing link refuses before GET", async () => {
  const env = { APP_ENV: "staging", BASE_URL: target.appOrigin, QA_APP_ORIGIN: target.appOrigin, NEXT_PUBLIC_SUPABASE_URL: "https://" + DEV_PROJECT_REF + ".supabase.co" };
  let requests = 0;
  const request = async url => { requests++; return { ok: true, url, json: async () => ({ ...target, appEnv: "staging" }) }; };
  await verifyConfiguredTarget({ env, request });
  assert.equal(requests, 1);
  await assert.rejects(verifyConfiguredTarget({ env, request, requireCli: true, cwd: new URL("./nonexistent", import.meta.url).pathname }), /cli-unavailable/);
  assert.equal(requests, 1);
});
test("worker capability checks same lease across a child process; missing, wrong, expired capabilities never reach API", async () => {
  const h = harness();
  let apiCalls = 0, descriptor;
  assert.throws(() => workerFetch(undefined), /session.missing/);
  await runMutationSession("fake", async session => {
    const broker = await serveWorkerSession(session);
    descriptor = broker.descriptor;
    try {
      const request = async (url, init) => {
        if (url === descriptor.url) return fetch(url, init);
        apiCalls++; return new Response("{}");
      };
      await workerFetch(descriptor, request)("https://" + DEV_PROJECT_REF + ".supabase.co/rest/v1/products");
      await assert.rejects(workerFetch({ ...descriptor, token: "0".repeat(64) }, request)("https://" + DEV_PROJECT_REF + ".supabase.co"), /worker-refused/);
      const moduleUrl = new URL("../../scripts/lib/worker-session.mjs", import.meta.url).href;
      const code = `import { workerFetch } from ${JSON.stringify(moduleUrl)}; const d = JSON.parse(process.env.QA_TEST_DESCRIPTOR); const f = workerFetch(d, async (u,i) => u === d.url ? fetch(u,i) : new Response("{}")); await f("https://" + d.target.projectRef + ".supabase.co/rest/v1/products");`;
      const child = spawn(process.execPath, ["--input-type=module", "-e", code], { env: { ...process.env, QA_TEST_DESCRIPTOR: JSON.stringify(descriptor) }, stdio: "ignore" });
      assert.equal(await new Promise(resolve => child.once("exit", resolve)), 0);
      assert.equal(h.acquired, 1);
    } finally { await broker.close(); }
  }, h.options);
  await assert.rejects(workerFetch(descriptor, async () => { throw new Error("closed"); })("https://ignored.invalid"), /worker-refused/);
  assert.equal(apiCalls, 1);
  assert.equal(h.released, 1);
});


test("a real local redirect and a non-staging response fail before lease acquisition", async () => {
  const server = createServer((req, res) => res.writeHead(302, { location: "/elsewhere" }).end());
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  const env = { APP_ENV: "staging", BASE_URL: origin, QA_APP_ORIGIN: origin, NEXT_PUBLIC_SUPABASE_URL: "https://" + DEV_PROJECT_REF + ".supabase.co" };
  let leases = 0, writes = 0;
  try {
    for (const request of [fetch, async url => ({ ok: true, url, json: async () => ({ ...target, appOrigin: origin, appEnv: "production" }) })]) {
      await assert.rejects(runMutationSession("fake", async () => { writes++; }, {
        verify: () => verifyConfiguredTarget({ env, request }), readiness: () => {},
        acquire: async () => { leases++; throw new Error("unexpected"); },
      }), /server-binding/);
    }
    assert.equal(leases, 0); assert.equal(writes, 0);
  } finally { await new Promise(resolve => server.close(resolve)); }
});
