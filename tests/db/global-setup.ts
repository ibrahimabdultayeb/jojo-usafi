/**
 * No legacy teardown is callable from this entry point. Backend-owned scenario
 * files still modify singleton settings, so the full DB suite remains BLOCKED.
 * Target verification and the project-wide lease share the scripts runner.
 */
import { runMutationSession } from "../../scripts/lib/gate-session.mjs";

export async function setup(): Promise<void> {
  await runMutationSession("test:db", async () => {
    throw new Error("BLOCKED: DB fixture/journal adapter is not registered");
  });
}

export async function teardown(): Promise<void> {
  // Failed setup creates no fixtures. Never sweep old manifests or match phones.
  throw new Error("BLOCKED: no verified DB run session; no cleanup attempted");
}
