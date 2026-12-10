import { assertLocalEnvironment, localFetch } from "../../scripts/lib/local-db-environment.mjs";
// Selected ONLY by vitest.db.local.config.ts; the shared worker remains unchanged.
export function verifiedWorkerContext() {
  const url = assertLocalEnvironment();
  return { target: { projectRef: "local-disposable", appOrigin: url.origin } };
}
export function verifiedWorkerFetch(): typeof fetch {
  return localFetch() as typeof fetch;
}
