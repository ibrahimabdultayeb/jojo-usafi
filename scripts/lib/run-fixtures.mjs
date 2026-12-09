import { randomUUID } from "node:crypto";
import { assertMutationSession } from "./gate-session.mjs";

// Only tables with explicit per-row markers are supported. No phone filters.
const MARKERS = Object.freeze({
  products: "sku",
  customers: "notes",
  orders: "customer_note",
  delivery_zones: "notes",
});
export function newFixtureRun() {
  const runId = randomUUID();
  return Object.freeze({ runId, marker: "QA-RUN:" + runId, sku: "ZZ" + runId.replaceAll("-", "").toUpperCase() + "-P1" });
}

/**
 * Adapter contract: insert is insert-only (never upsert); deleteExact compares
 * BOTH id and marker atomically, refuses non-owned dependent rows, and returns
 * affected count. SQL ledger cleanup needs its own transaction adapter.
 * No fabricated Supabase RPC is called here.
 */
export function ownedFixtures(session, adapter, run = newFixtureRun()) {
  assertMutationSession(session);
  const created = [];
  let uncertain = false;
  return Object.freeze({
    run,
    async create(table, values) {
      assertMutationSession(session);
      const column = MARKERS[table];
      if (!column) throw new Error("BLOCKED: fixture.unsupported-table");
      const id = randomUUID();
      const marker = table === "products" ? run.sku : run.marker;
      await session.beforeWrite();
      let response;
      try { response = await adapter.insert(table, { ...values, id, [column]: marker }); }
      catch { uncertain = true; throw new Error("BLOCKED: fixture.insert-ambiguous; retain lease"); }
      if (response.error) throw new Error("BLOCKED: fixture.insert-refused");
      if (response.data?.id !== id || response.data?.[column] !== marker) {
        uncertain = true;
        throw new Error("BLOCKED: fixture.insert-unconfirmed; retain lease");
      }
      created.push(Object.freeze({ table, id, column, marker }));
      return response.data;
    },
    async cleanup() {
      assertMutationSession(session);
      if (uncertain) throw new Error("BLOCKED: fixture.recovery-required");
      while (created.length) {
        const row = created.at(-1);
        await session.beforeWrite();
        const result = await adapter.deleteExact(row);
        if (result.error || result.count !== 1) throw new Error("BLOCKED: fixture.cleanup-unconfirmed; retain lease");
        created.pop();
      }
    },
  });
}
