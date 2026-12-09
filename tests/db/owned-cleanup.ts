import { assertMutationSession } from "../../scripts/lib/gate-session.mjs";
import { renderOwnedCleanup } from "../../scripts/lib/owned-cleanup-sql.mjs";

interface Session {
  beforeWrite(): Promise<void>;
}
interface Run {
  runId: string;
  marker: string;
  sku: string;
}
interface Receipt {
  table: string;
  id: string;
  column: string;
  marker: string;
}

/**
 * The caller supplies a reviewed executor for the already-verified project.
 * No CLI target inference, auto-recovery or phone-based template substitution.
 * Not enabled in global setup while Backend's scenarios remain unsafe.
 */
export async function cleanupOwnedRows(
  session: Session,
  run: Run,
  receipts: Receipt[],
  executeVerifiedSql: (sql: string) => Promise<{ committed: boolean }>,
): Promise<void> {
  assertMutationSession(session);
  const sql = renderOwnedCleanup(run, receipts);
  await session.beforeWrite();
  const result = await executeVerifiedSql(sql);
  if (!result.committed) throw new Error("BLOCKED: cleanup transaction not confirmed");
  await session.beforeWrite();
}
