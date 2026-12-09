import type { TestProject } from "vitest/node";
import { runMutationSession } from "../../scripts/lib/gate-session.mjs";
import { serveWorkerSession } from "../../scripts/lib/worker-session.mjs";

/**
 * Hold one session from setup through workers and teardown. The readiness gate
 * still refuses before lease acquisition. Backend fixture integration must
 * replace prepareFixtures before registration; no legacy fixture imports.
 */
export async function setup(project: TestProject): Promise<() => Promise<void>> {
  let finish!: () => void;
  let ready!: () => void;
  let failed!: (error: unknown) => void;
  const started = new Promise<void>((resolve, reject) => { ready = resolve; failed = reject; });
  const finished = new Promise<void>(resolve => { finish = resolve; });
  const running = runMutationSession("test:db", async (session: { target: { projectRef: string; appOrigin: string }; beforeWrite(): Promise<void> }) => {
    // Do not expose clients until all run-owned fixture preparation is reviewed.
    await prepareFixtures();
    const broker = await serveWorkerSession(session);
    try {
      project.provide("qaSession", broker.descriptor);
      ready();
      await finished;
      // Cleanup implementation is deliberately unavailable; never release on failure.
      throw new Error("BLOCKED: DB fixture cleanup adapter is not registered");
    } finally { await broker.close(); }
  });
  void running.catch(failed);
  await started;
  return async () => { finish(); await running; };
}
async function prepareFixtures(): Promise<void> {
  throw new Error("BLOCKED: DB fixture/journal adapter is not registered");
}

