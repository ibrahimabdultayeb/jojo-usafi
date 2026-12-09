import { randomUUID, randomBytes } from "node:crypto";
import { assertMutationSession } from "./gate-session.mjs";
import { serviceClientFor } from "./service-client.mjs";
import { newFixtureRun } from "./run-fixtures.mjs";
import { ownedCleanupExecutor } from "./cleanup-executor.mjs";
const fail = code => { throw new Error("BLOCKED: fixture." + code); };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const columns = { products: "sku", customers: "notes", delivery_zones: "notes" };
/** Concrete HTTP adapters. Not registered by any live gate until Backend review. */
export function concreteFixtures(session, {
  env = process.env, client = serviceClientFor(session.target, env),
  run = newFixtureRun(), cleanup = ownedCleanupExecutor(session),
} = {}) {
  assertMutationSession(session);
  const receipts = [];
  const rows = new Map();
  const authIds = new Set();
  let uncertain = false;
  const checked = async operation => {
    await session.beforeWrite();
    try { return await operation(); }
    catch { uncertain = true; fail("request-ambiguous; retain lease"); }
  };
  const record = (table, data, column, marker) => {
    if (!uuid.test(data?.id ?? "") || data[column] !== marker) {
      uncertain = true; fail("receipt-unconfirmed; retain lease");
    }
    const receipt = Object.freeze({ table, id: data.id, column, marker });
    receipts.push(receipt);
    rows.set(table + ":" + data.id, structuredClone(data));
    return structuredClone(data);
  };
  return Object.freeze({
    run,
    get receipts() { return structuredClone(receipts); },
    async create(table, values) {
      const column = columns[table];
      if (!column) fail("unsupported-table");
      const id = randomUUID();
      const marker = table === "products" ? run.sku : run.marker;
      const response = await checked(() => client.from(table).insert({ ...values, id, [column]: marker }).select("*").single());
      if (response.error) fail("insert-refused");
      if (response.data?.id !== id) { uncertain = true; fail("receipt-unconfirmed"); }
      return record(table, response.data, column, marker);
    },
    async placeOrder(values) {
      // Placement RPC upserts customers by phone. Require an already-confirmed
      // run-owned customer and never infer ownership from a phone prefix.
      const customer = [...rows.entries()].find(([key, row]) => key.startsWith("customers:") && row.phone_e164 === values.p_customer_phone_e164)?.[1];
      const zone = [...rows.entries()].find(([key, row]) => key.startsWith("delivery_zones:") && row.slug === values.p_zone_slug)?.[1];
      const products = [...rows.entries()].filter(([key]) => key.startsWith("products:")).map(([, row]) => row);
      if (!customer || !zone || !Array.isArray(values.p_items) || !values.p_items.length ||
          values.p_items.some(item => !products.some(p => p.sku === item.sku))) fail("order.dependencies");
      // Re-read the exact customer before RPC to refuse ownership drift.
      const current = await client.from("customers").select("*").eq("id", customer.id).single();
      if (current.error || current.data?.notes !== run.marker || current.data.phone_e164 !== customer.phone_e164) fail("customer.changed");
      const placed = await checked(() => client.rpc("jojo_place_order", { ...values, p_customer_note: run.marker }));
      if (placed.error) fail("order-refused");
      if (!uuid.test(placed.data?.order_id ?? "")) { uncertain = true; fail("order-unconfirmed"); }
      const result = await client.from("orders").select("*").eq("id", placed.data.order_id).single();
      if (result.error || result.data?.customer_id !== customer.id) { uncertain = true; fail("order-unconfirmed"); }
      return record("orders", result.data, "customer_note", run.marker);
    },
    async childReceipts(orderId) {
      if (!rows.has("orders:" + orderId)) fail("child.parent");
      const parent = await client.from("orders").select("id,customer_note").eq("id", orderId).single();
      if (parent.error || parent.data?.customer_note !== run.marker) fail("child.parent-changed");
      const children = [];
      for (const table of ["order_items", "order_events", "inventory_movements"]) {
        const result = await client.from(table).select("id,order_id").eq("order_id", orderId);
        if (result.error || !Array.isArray(result.data)) fail("child.read");
        for (const row of result.data) {
          if (!uuid.test(row.id) || row.order_id !== orderId) fail("child.receipt");
          children.push({ table, id: row.id, orderId });
        }
      }
      // Observation only: provenance and append-only exception need Backend review.
      return Object.freeze(children.map(row => Object.freeze(row)));
    },
    async createAuth(role) {
      if (!["manager", "order_staff"].includes(role)) fail("auth.role");
      const email = "qa-" + role.replace("_", "-") + "-" + run.runId + "@jojo-usafi.test";
      const password = randomBytes(32).toString("base64url");
      const app_metadata = { qa_fixture: true, qa_project_ref: session.target.projectRef, qa_run_id: run.runId };
      const result = await checked(() => client.auth.admin.createUser({ email, password, email_confirm: true, app_metadata }));
      if (result.error) fail("auth.create-refused");
      const user = result.data?.user;
      if (!uuid.test(user?.id ?? "") || user.email !== email ||
          Object.entries(app_metadata).some(([key, value]) => user.app_metadata?.[key] !== value)) {
        uncertain = true; fail("auth.unconfirmed");
      }
      authIds.add(user.id);
      // Role is a requested profile role, NOT an Auth metadata permission.
      return { id: user.id, email, password, role };
    },
    async deleteAuth(id) {
      if (!authIds.has(id)) fail("auth.not-owned");
      const result = await client.auth.admin.getUserById(id);
      const user = result.data?.user;
      if (result.error || user?.id !== id || user.app_metadata?.qa_run_id !== run.runId ||
          user.app_metadata?.qa_fixture !== true || user.app_metadata?.qa_project_ref !== session.target.projectRef) fail("auth.changed");
      const deleted = await checked(() => client.auth.admin.deleteUser(id));
      if (deleted.error) fail("auth.delete-refused");
      const absent = await client.auth.admin.getUserById(id);
      if (absent.data?.user || absent.error?.status !== 404) fail("auth.delete-unconfirmed");
      authIds.delete(id);
    },
    async cleanup() {
      if (uncertain) fail("recovery-required");
      if (authIds.size) fail("auth.cleanup-required");
      if (receipts.length) await cleanup(run, structuredClone(receipts));
      receipts.length = 0;
    },
  });
}
/** Failure cleanup is bounded to this journal; original failure keeps the lease. */
export async function withFixtureSetup(fixtures, work) {
  try { return await work(fixtures); }
  catch (error) {
    try { await fixtures.cleanup(); } catch { throw new Error("BLOCKED: setup.cleanup-incomplete; retain lease"); }
    throw error;
  }
}
