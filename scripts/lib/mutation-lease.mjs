import { mkdirSync, openSync, closeSync, writeFileSync, readFileSync, unlinkSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DEV_PROJECT_REF } from "./target-verify.mjs";

// Shared across worktrees for this Windows account. NOT a distributed database lock.
export const LEASE_ROOT = join(homedir(), ".jojo-usafi", "mutation-leases");
export function acquireMutationLease(target, { root = LEASE_ROOT, now = Date.now, staleAfterMs = 120000 } = {}) {
  if (target?.projectRef !== DEV_PROJECT_REF) throw new Error("BLOCKED: lease.target");
  mkdirSync(root, { recursive: true });
  const file = join(root, DEV_PROJECT_REF + ".json");
  const owner = randomUUID();
  let descriptor;
  try { descriptor = openSync(file, "wx", 0o600); }
  catch (error) {
    if (error.code !== "EEXIST") throw new Error("BLOCKED: lease.unavailable");
    let stale = false;
    try { stale = now() - statSync(file).mtimeMs > staleAfterMs; }
    catch { throw new Error("BLOCKED: lease.unreadable"); }
    throw new Error(stale ? "BLOCKED: lease.stale; inspect owner and abandoned fixtures; never auto-steal" : "BLOCKED: lease.busy");
  }
  const record = { owner, pid: process.pid, startedAt: now(), projectRef: DEV_PROJECT_REF };
  try { writeFileSync(descriptor, JSON.stringify(record)); }
  finally { closeSync(descriptor); }
  let released = false;
  function assertOwned() {
    if (released) throw new Error("BLOCKED: lease.released");
    let current;
    try { current = JSON.parse(readFileSync(file, "utf8")); }
    catch { throw new Error("BLOCKED: lease.lost"); }
    if (current.owner !== owner) throw new Error("BLOCKED: lease.lost");
  }
  return {
    file,
    assertOwned,
    heartbeat() { assertOwned(); writeFileSync(file, JSON.stringify({ ...record, heartbeatAt: now() })); },
    release() { if (released) return; assertOwned(); unlinkSync(file); released = true; },
  };
}

export async function withMutationLease(target, work, options) {
  const lease = acquireMutationLease(target, options);
  let lost = false;
  const heartbeat = setInterval(() => {
    try { lease.heartbeat(); } catch { lost = true; }
  }, 30000);
  heartbeat.unref();
  try {
    const result = await work(() => {
      if (lost) throw new Error("BLOCKED: lease.lost");
      lease.assertOwned();
    });
    lease.assertOwned();
    return result;
  } finally {
    clearInterval(heartbeat);
    lease.release();
  }
}
