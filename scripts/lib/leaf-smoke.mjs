import { assertMutationSession } from "./gate-session.mjs";
import { concreteFixtures } from "./concrete-fixtures.mjs";

// No guessed real mobile number, environment override or schema bypass.
// Lead must resolve the test-phone/schema contract before registering this gate.
export function leafCustomerValues() {
  throw new Error("BLOCKED: leaf.test-phone-contract-unresolved");
}

/** Exactly two insert-only leaves; no orders, media, profiles or product children.
 * customerValues injection is for isolated tests only; runGate supplies none.
 * Do not use withFixtureSetup: failed work must stop without cleanup or retry.
 */
export async function leafSmoke(session, { customerValues = leafCustomerValues } = {}) {
  assertMutationSession(session);
  try {
    // Resolve the whole plan before the first fixture write.
    const customer = customerValues(session.run);
    const fixtures = concreteFixtures(session, { client: session.client });
    const plan = [
      ["delivery_zones", {
        slug: "qa-leaf-" + session.run.runId,
        name: "QA TEST ONLY " + session.run.runId,
        active: false,
      }],
      ["customers", customer],
    ];
    for (const [table, values] of plan) {
      const row = await fixtures.create(table, values);
      session.report("leaf: " + table + " exact insert receipt confirmed");
      const read = await session.client.from(table).select("id,notes").eq("id", row.id).single();
      if (read?.error || read?.data?.id !== row.id || read.data.notes !== session.run.marker) {
        throw new Error("BLOCKED: leaf.reread-unconfirmed");
      }
      session.report("leaf: " + table + " exact ID/marker reread verified");
    }
    const receipts = fixtures.receipts;
    if (receipts.length !== 2 || receipts[0].table !== "delivery_zones" ||
        receipts[1].table !== "customers" || receipts.some(r => r.confirmed !== true)) {
      throw new Error("BLOCKED: leaf.inventory-unexpected");
    }
    await fixtures.cleanup();
    session.report("leaf: cleanup exact set/count verified (2)");
    if (fixtures.receipts.length !== 0 || session.journal.inventory.length !== 0) {
      throw new Error("BLOCKED: leaf.inventory-not-empty");
    }
    session.journal.assertComplete();
  } catch (error) {
    session.block();
    if (error instanceof Error && error.message.startsWith("BLOCKED:")) throw error;
    throw new Error("BLOCKED: leaf.request-ambiguous; retain lease; no retry");
  }
}
