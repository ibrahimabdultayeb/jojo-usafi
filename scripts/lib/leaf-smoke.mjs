import { assertMutationSession } from "./gate-session.mjs";
import { concreteFixtures } from "./concrete-fixtures.mjs";

// Deferred: Owner-controlled value from Granular Vault only. Never report it.
export function leafCustomerValues(run, { env = process.env, journal } = {}) {
  const phone = env.QA_TEST_CUSTOMER_PHONE;
  journal?.record("customer-phone", { status: phone ? "present" : "absent" });
  // Length also excludes the final newline allowed by JavaScript's $ anchor.
  if (typeof phone !== "string" || phone.length !== 13 || !/^\+255[67][0-9]{8}$/.test(phone)) {
    throw new Error("BLOCKED: leaf.test-phone-contract-unresolved");
  }
  return { full_name: "QA TEST ONLY " + run.marker, phone_e164: phone, marketing_opt_in: false };
}

/** Default: ONE zone. Customer option requires a separate reviewed Lead change
 * at the call site; neither the CLI nor environment selects it.
 * Do not use withFixtureSetup: failed work stops without cleanup or retry.
 */
export async function leafSmoke(session, { plan = "zone-only", env = process.env } = {}) {
  assertMutationSession(session);
  try {
    if (!["zone-only", "zone-and-customer"].includes(plan)) {
      throw new Error("BLOCKED: leaf.plan-unsupported");
    }
    const fixtures = concreteFixtures(session, { client: session.client });
    const fixturePlan = [
      ["delivery_zones", {
        slug: session.run.marker.toLowerCase().replace(":", "-"),
        name: "QA TEST ONLY " + session.run.marker,
        active: false,
      }],
    ];
    // Resolve the entire plan before inserts. Default never reads the phone.
    if (plan === "zone-and-customer") {
      fixturePlan.push(["customers", leafCustomerValues(session.run, { env, journal: session.journal })]);
    }
    for (const [table, values] of fixturePlan) {
      const row = await fixtures.create(table, values);
      session.report("leaf: " + table + " exact insert receipt confirmed");
      const read = await session.client.from(table).select("id,notes").eq("id", row.id).single();
      if (read?.error || read?.data?.id !== row.id || read.data.notes !== session.run.marker) {
        throw new Error("BLOCKED: leaf.reread-unconfirmed");
      }
      session.report("leaf: " + table + " exact ID/marker reread verified");
    }
    const receipts = fixtures.receipts;
    if (receipts.length !== fixturePlan.length ||
        receipts.some((r, i) => r.confirmed !== true || r.table !== fixturePlan[i][0])) {
      throw new Error("BLOCKED: leaf.inventory-unexpected");
    }
    await fixtures.cleanup();
    session.report("leaf: cleanup exact set/count verified (" + fixturePlan.length + ")");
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
