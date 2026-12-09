import { verifyConfiguredTarget } from "./target-verify.mjs";
import { acquireProjectLease } from "./project-lease.mjs";
import { assertGateReady } from "./gate-policy.mjs";

const sessions = new WeakSet();

/**
 * One order for all runners: target READS, account READS, readiness, lease,
 * fixture writes, checked cleanup, release. Unknown/live-unready gates never
 * acquire a remote lock. Dependencies make the entire orchestration testable
 * without credentials or network.
 */
export async function runMutationSession(name, work, {
  verify = verifyConfiguredTarget,
  verifyAccounts = async () => {},
  readiness = assertGateReady,
  acquire = acquireProjectLease,
  storage,
} = {}) {
  const target = await verify();
  await verifyAccounts(target);
  readiness(name);
  const lease = await acquire(target, storage);
  const session = Object.freeze({
    target,
    async beforeWrite() {
      if (!sessions.has(session)) throw new Error("BLOCKED: session.missing");
      const current = await verify();
      if (current.projectRef !== target.projectRef || current.appOrigin !== target.appOrigin) {
        throw new Error("BLOCKED: session.target-changed");
      }
      await lease.assertOwned();
    },
  });
  sessions.add(session);
  // An adapter returning means BOTH its work and cleanup were verified.
  // On any failure retain the lease: automatic release could race delayed writes.
  try {
    await session.beforeWrite();
    const result = await work(session);
    await session.beforeWrite();
    await lease.release();
    return result;
  } finally {
    sessions.delete(session);
  }
}

export function assertMutationSession(session) {
  if (!session || !sessions.has(session)) throw new Error("BLOCKED: session.missing");
}

/** Direct scripts and npm both take this same entry, with redacted failures. */
export async function runGate(name) {
  try {
    await runMutationSession(name, async () => {
      throw new Error("BLOCKED: gate.adapter-missing");
    });
  } catch (error) {
    const message = error instanceof Error && error.message.startsWith("BLOCKED:")
      ? error.message : "BLOCKED: gate.preflight-failed";
    console.error(message);
    process.exitCode = 2;
  }
}

/** Guard retained source before it evaluates any operational statement. */
export async function refuseLegacyGate(name) {
  await runMutationSession(name, async () => {
    throw new Error("BLOCKED: gate.adapter-missing");
  });
  throw new Error("BLOCKED: gate.adapter-missing");
}
