/**
 * A deliberate quarantine, not a claim that legacy implementations are safe.
 * No environment switch bypasses it. Lift entries only with reviewed adapters
 * and isolated proofs. This keeps npm wiring reviewable within QA ownership.
 */
export const BLOCKED_GATES = Object.freeze({
  "test:db": "exact-ID fixture/teardown integration and shared-settings scenarios need Backend review",
  "verify:commerce": "run-owned commerce fixtures and exact-ID cleanup are not integrated",
  "verify:cache": "unowned implementation changes a real SKU and restores its price",
  "verify:website": "unowned implementation restores shared shop settings",
  "verify:password-link": "unowned implementation lacks verified targets and checked cleanup",
  "qa:staff": "account lifecycle needs independently designated identity and no credential output",
  "qa:deployed": "job endpoint probes need verified server binding",
  "qa:screenshots": "server target attestation and deterministic run-owned order states are pending",
});
export function assertGateReady(name) {
  throw new Error("BLOCKED: " + (BLOCKED_GATES[name] ?? "unknown shared-data gate"));
}
