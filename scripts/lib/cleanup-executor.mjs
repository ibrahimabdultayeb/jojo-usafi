import { assertMutationSession } from "./gate-session.mjs";
import { renderOwnedCleanup } from "./owned-cleanup-sql.mjs";
// Imported, not ported: the reviewed Backend pure contract is authoritative.
import { cleanupRequest, verifyCleanupResult } from "../../docs/qa/BE-09/receipt-contract.mjs";
export function ownedCleanupExecutor(session, client = session.client) {
  assertMutationSession(session);
  let attempted = false;
  return async (run, receipts) => {
    if (attempted) throw new Error("BLOCKED: cleanup.already-attempted; retain lease");
    if (run.runId !== session.binding.runId || run.marker !== session.binding.marker) throw new Error("BLOCKED: cleanup.run");
    // Local validation only. Discard SQL; it must NEVER leave this process.
    renderOwnedCleanup(run, receipts);
    if (receipts.some(row => !["customers", "delivery_zones", "products"].includes(row.table))) {
      throw new Error("BLOCKED: cleanup.order-or-child-treatment-required");
    }
    const request = cleanupRequest(session.binding, receipts);
    await session.beforeWrite();
    if (!client?.rpc) throw new Error("BLOCKED: cleanup.client-required");
    attempted = true;
    try {
      const response = await client.rpc("qa_owned_cleanup", { p: request });
      if (response?.error) throw new Error();
      verifyCleanupResult(request, response?.data);
      for (const row of request.receipts) session.journal.record("cleanup", row);
      return { count: response.data.count };
    } catch {
      session.block?.("cleanup.ambiguous");
      throw new Error("BLOCKED: cleanup.unconfirmed; retain lease; no retry");
    }
  };
}
