import { verifyConfiguredTarget } from "./target-verify.mjs";
import { acquireProjectLease } from "./project-lease.mjs";
import { assertGateReady } from "./gate-policy.mjs";

import { createRunJournal } from "./run-journal.mjs";
import { newFixtureRun } from "./run-fixtures.mjs";
import { serviceClientFor } from "./service-client.mjs";
import { backendLeaseLifecycle } from "./backend-lease.mjs";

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
  client,
  run = newFixtureRun(),
  lifecycle,
  journalFactory = createRunJournal,
  report = () => {},
} = {}) {
  const target = await verify();
  await verifyAccounts(target);
  readiness(name);
  if (!lifecycle) {
    client ??= serviceClientFor(target);
    lifecycle = backendLeaseLifecycle(client);
  }
  const journal = journalFactory(run, target);
  report("leaf: manifest created");
  await lifecycle.policies();
  report("leaf: policy/private-bucket checks verified");
  const lease = await acquire(target, storage ?? client?.storage, { run });
  report("leaf: insert-only Storage body/metadata verified");
  const binding = lease.binding ?? Object.freeze({ owner: lease.owner, projectRef: target.projectRef, runId: run.runId, marker: run.marker });
  journal.record("binding", binding);
  await lifecycle.bind(binding);
  journal.record("bound", binding);
  report("leaf: bind verified");
  let ended = false;
  let blocked = false;
  const session = Object.freeze({
    target,
    run,
    binding,
    client,
    journal,
    report,
    block() { blocked = true; journal.record("failed"); },
    async beforeWrite() {
      if (blocked || ended || !sessions.has(session)) throw new Error("BLOCKED: session.missing");
      const current = await verify();
      if (current.projectRef !== target.projectRef || current.appOrigin !== target.appOrigin) {
        throw new Error("BLOCKED: session.target-changed");
      }
      await lease.assertOwned();
      if (blocked || ended || !sessions.has(session)) throw new Error("BLOCKED: session.missing");
    },
  });
  sessions.add(session);
  // An adapter returning means BOTH its work and cleanup were verified.
  // On any failure retain the lease: automatic release could race delayed writes.
  try {
    await session.beforeWrite();
    const result = await work(session);
    await session.beforeWrite();
    // End blocks further worker writes even if the response is ambiguous.
    journal.assertComplete();
    report("leaf: inventory empty");
    ended = true;
    journal.record("ending", binding);
    await lifecycle.end(binding);
    journal.record("ended", binding);
    report("leaf: end verified");
    await lease.release();
    journal.record("released", binding);
    report("leaf: owner/ID/version-checked Storage removal verified");
    return result;
  } catch (error) {
    journal.record("failed");
    throw error;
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
    await runMutationSession(name, async session => {
      if (name !== "qa:leaf-smoke") throw new Error("BLOCKED: gate.adapter-missing");
      const { leafSmoke } = await import("./leaf-smoke.mjs");
      await leafSmoke(session);
    }, { report: name === "qa:leaf-smoke" ? line => console.log(line) : undefined });
    if (name === "qa:leaf-smoke") console.log("PASS: qa:leaf-smoke");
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
