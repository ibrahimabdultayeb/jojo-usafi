import { assertMutationSession } from "./gate-session.mjs";
import { renderOwnedCleanup } from "./owned-cleanup-sql.mjs";
/** Proposed Backend RPC is NOT deployed/registered. Never send speculative SQL. */
export function ownedCleanupExecutor(session) {
  assertMutationSession(session);
  return async (run, receipts) => {
    renderOwnedCleanup(run, receipts);
    await session.beforeWrite();
    throw new Error("BLOCKED: cleanup.backend-rpc-required");
  };
}
