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
        // Schema 20260909090300_customers_and_delivery.sql:68-76:
        // unique slug/name, active at :74; omit fee/free_delivery/sort defaults.
        // Checkout filters active at src/lib/commerce/checkout.ts:180;
        // public RLS :476 and commerce quote/order :225/:303 reject inactive.
        active: false,
      }],
    ];
    // Resolve the entire plan before inserts. Default never reads the phone.
    if (plan === "zone-and-customer") {
      fixturePlan.push(["customers", leafCustomerValues(session.run, { env, journal: session.journal })]);
    }
    for (const [table, values] of fixturePlan) {
      const row = await fixtures.create(table, values);
      const zoneMatches = data => table !== "delivery_zones" ||
        (data?.active === false && data.slug === values.slug && data.name === values.name);
      if (!zoneMatches(row)) throw new Error("BLOCKED: leaf.zone-insert-unconfirmed");
      session.report("leaf: " + table + " exact insert receipt confirmed");
      const columns = table === "delivery_zones" ? "id,notes,active,slug,name" : "id,notes";
      const read = await session.client.from(table).select(columns).eq("id", row.id).single();
      if (read?.error || read?.data?.id !== row.id || read.data.notes !== session.run.marker || !zoneMatches(read.data)) {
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
