/**
 * No environment variable bypasses a blocked gate. Live adapters must be
 * explicitly reviewed and registered; blocked paths never load old code.
 */
export const BLOCKED_GATES = Object.freeze({
  // LEAD REGISTRATION: remove only the following entry after checklist step 12 review.
  "qa:leaf-smoke": "BE-09 is unapplied; Lead runtime review and isolated leaf scenario registration required",
  "test:db": "Backend scenarios 02, 13 and 14 need safe SQL/settings execution; fixture journal integration pending",
  "verify:commerce": "run-owned commerce/browser adapter and exact ledger cleanup pending",
  "verify:cache": "no run-owned public SKU cache adapter; real-price restore removed",
  "verify:website": "singleton settings have no run-owned path; shared-settings restore removed",
  "verify:password-link": "run-owned Auth adapter and checked cleanup pending",
  "qa:staff": "independently designated staff lifecycle adapter pending; legacy resets removed",
  "qa:deployed": "job probes require reviewed target-bound adapter",
  "qa:screenshots": "deterministic run-owned order-state adapter pending",
  "dev:orders": "run-owned SKU/customer/order adapter pending; real-SKU seed removed",
  "dev:zones": "persistent demo-zone seeding retired; use a run-owned fixture adapter",
  "catalogue:import": "business-data import is not a disposable QA fixture operation",
  "owner:claim": "real Owner bootstrap is not a disposable QA fixture operation",
});
export function assertGateReady(name) {
  if (Object.hasOwn(BLOCKED_GATES, name)) throw new Error("BLOCKED: " + BLOCKED_GATES[name]);
  if (name === "qa:leaf-smoke") return;
  throw new Error("BLOCKED: unknown shared-data gate");
}
