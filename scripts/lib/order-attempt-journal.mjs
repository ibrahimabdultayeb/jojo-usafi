import { randomUUID, createHash } from "node:crypto";
import { mkdirSync, openSync, writeFileSync, fsyncSync, closeSync, readFileSync } from "node:fs";
import { join } from "node:path";
const fail = () => { throw new Error("BLOCKED: fixture.order-journal"); };
/** One journal directory per run, supplied by the runner. No credentials stored.
 * Exclusive files are immutable; flush before acknowledging persistence.
 * Concurrent writers must agree. Corruption/partial writes require recovery.
 */
export function orderAttemptJournal(directory, run) {
  if (!directory || !/^[0-9a-f-]{36}$/.test(run?.runId ?? "")) fail();
  mkdirSync(directory, { recursive: true });
  const read = file => {
    try { return JSON.parse(readFileSync(file, "utf8")); } catch { fail(); }
  };
  const saveOnce = (file, value) => {
    let fd;
    try {
      fd = openSync(file, "wx", 0o600);
      writeFileSync(fd, JSON.stringify(value) + "\n");
      fsyncSync(fd);
    } catch (error) {
      if (error.code !== "EEXIST") fail();
    } finally { if (fd !== undefined) closeSync(fd); }
    return read(file);
  };
  const owner = saveOnce(join(directory, "run.json"), { runId: run.runId, marker: run.marker });
  if (owner.runId !== run.runId || owner.marker !== run.marker) fail();
  const fileFor = name => join(directory, createHash("sha256").update(name).digest("hex"));
  return Object.freeze({
    prepare(name, intent) {
      if (typeof name !== "string" || !name.trim() || name.length > 120) fail();
      const value = saveOnce(fileFor(name) + ".attempt.json", {
        runId: run.runId, name, attemptKey: randomUUID(), intent,
      });
      if (value.runId !== run.runId || value.name !== name ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value.attemptKey ?? "")) fail();
      if (JSON.stringify(value.intent) !== JSON.stringify(intent)) {
        throw new Error("BLOCKED: fixture.ATTEMPT_CONFLICT; retain lease");
      }
      return value;
    },
    confirm(attempt, receipt) {
      const prepared = read(fileFor(attempt.name) + ".attempt.json");
      if (JSON.stringify(prepared) !== JSON.stringify(attempt) || receipt.attemptKey !== attempt.attemptKey) fail();
      const stored = saveOnce(fileFor(attempt.name) + ".receipt.json", { runId: run.runId, ...receipt });
      if (JSON.stringify(stored) !== JSON.stringify({ runId: run.runId, ...receipt })) fail();
      return receipt;
    },
  });
}
