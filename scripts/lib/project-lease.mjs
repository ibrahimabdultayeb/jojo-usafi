import { randomUUID } from "node:crypto";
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
export async function acquireProjectLease(target, storage, { now = Date.now, staleAfterMs = 3600000 } = {}) {
  if (target?.projectRef !== DEV_PROJECT_REF || !target.appOrigin) fail("target");
  if (!storage) fail("unavailable");
  const bucket = storage.from(LEASE_BUCKET);
  const owner = randomUUID();
  const record = { owner, projectRef: target.projectRef, appOrigin: target.appOrigin, startedAt: now() };
  const read = async () => {
    let response;
    try { response = await bucket.download(LEASE_OBJECT); } catch { fail("unreadable"); }
    if (response.error || !response.data) fail("unreadable");
    try { return JSON.parse(await response.data.text()); } catch { fail("invalid"); }
  };
  let created;
  try {
    created = await bucket.upload(LEASE_OBJECT, JSON.stringify(record), {
      contentType: "application/json", cacheControl: "0", upsert: false,
    });
  } catch { fail("acquisition-ambiguous; do not retry or remove the object"); }
  if (created.error) {
    // No mutation of an existing object, including a stale one.
    const previous = await read();
    const stale = Number.isFinite(previous.startedAt) && now() - previous.startedAt > staleAfterMs;
    fail(stale ? "stale; inspect abandoned run; never auto-steal" : "busy-or-unavailable");
  }
  let released = false;
  const assertOwned = async () => {
    if (released) fail("released");
    const current = await read();
    if (current.owner !== owner || current.projectRef !== target.projectRef ||
        current.appOrigin !== target.appOrigin) fail("lost");
  };
  await assertOwned();
  return Object.freeze({
    owner,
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
