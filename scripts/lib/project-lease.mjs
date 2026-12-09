import { randomUUID } from "node:crypto";
import { newFixtureRun } from "./run-fixtures.mjs";
import { DEV_PROJECT_REF } from "./target-verify.mjs";

export const LEASE_BUCKET = "qa-mutation-leases";
export const LEASE_OBJECT = "project.json";
const fail = code => { throw new Error("BLOCKED: lease." + code); };

/**
 * Project-wide cooperative exclusion using a private Storage object.
 * Atomic insert (upsert:false), never automatic expiry/takeover.
 * The bucket must already exist with no browser write policies.
 * A crash/ambiguous response retains the object for reviewed recovery.
 */
export async function acquireProjectLease(target, storage, { now = Date.now, staleAfterMs = 3600000, run = newFixtureRun() } = {}) {
  if (target?.projectRef !== DEV_PROJECT_REF || !target.appOrigin) fail("target");
  if (!storage) fail("unavailable");
  const bucket = storage.from(LEASE_BUCKET);
  const owner = randomUUID();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(run.runId) || run.marker !== "QA-RUN:" + run.runId) fail("run");
  const binding = Object.freeze({ owner, projectRef: target.projectRef, runId: run.runId, marker: run.marker });
  const record = { ...binding, projectRef: target.projectRef, appOrigin: target.appOrigin, startedAt: now() };
  const read = async () => {
    let response;
    try { response = await bucket.download(LEASE_OBJECT); } catch { fail("unreadable"); }
    if (response.error || !response.data) fail("unreadable");
    try { return JSON.parse(await response.data.text()); } catch { fail("invalid"); }
  };
  let created;
  try {
    created = await bucket.upload(LEASE_OBJECT, JSON.stringify(record), {
      contentType: "application/json", cacheControl: "0", upsert: false, metadata: binding,
    });
  } catch { fail("acquisition-ambiguous; do not retry or remove the object"); }
  if (created.error) {
    // No mutation of an existing object, including a stale one.
    const previous = await read();
    const stale = Number.isFinite(previous.startedAt) && now() - previous.startedAt > staleAfterMs;
    fail(stale ? "stale; inspect abandoned run; never auto-steal" : "busy-or-unavailable");
  }
  let released = false;
  let identity;
  const readInfo = async () => {
    let response;
    try { response = await bucket.info(LEASE_OBJECT); } catch { fail("metadata-unavailable"); }
    const info = response?.data;
    // Installed Storage SDK info() exposes custom metadata here. The deployed
    // mapping to storage.objects.user_metadata still requires Lead verification.
    if (response?.error || !info?.id || typeof info.version !== "string" || !info.version ||
        Object.entries(binding).some(([key, value]) => info.metadata?.[key] !== value)) fail("metadata-unconfirmed");
    return info;
  };
  const assertOwned = async () => {
    if (released) fail("released");
    const current = await read();
    if (Object.entries(record).some(([key, value]) => current[key] !== value)) fail("lost");
    const info = await readInfo();
    if (identity && (info.id !== identity.id || info.version !== identity.version ||
        JSON.stringify(info.metadata) !== JSON.stringify(identity.metadata))) fail("lost");
    identity ??= structuredClone(info);
  };
  await assertOwned();
  return Object.freeze({
    owner,
    binding,
    run,
    assertOwned,
    async release() {
      if (released) return;
      await assertOwned();
      let response;
      try { response = await bucket.remove([LEASE_OBJECT]); } catch { fail("release-ambiguous"); }
      if (response.error) fail("release-failed");
      released = true;
    },
  });
}
