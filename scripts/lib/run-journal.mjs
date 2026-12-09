import { mkdirSync, openSync, writeFileSync, fsyncSync, closeSync } from "node:fs";
import { join } from "node:path";
const fail = () => { throw new Error("BLOCKED: journal.persistence-or-contract"); };
const kinds = new Set(["binding", "bound", "prepared", "confirmed", "order-pending", "order-confirmed", "cleanup", "auth-created", "auth-deleted", "ending", "ended", "released", "failed", "customer-phone"]);
/** No snapshots, intents, contact data, tokens, credentials or raw errors.
 * Immutable manifest + exclusively created, fsynced event files. Never reopen
 * an old run for execution/adoption; recovery is a separate reviewed action.
 */
export function createRunJournal(run, target, { root = join(process.cwd(), "tests", "qa", ".runs") } = {}) {
  if (!/^[0-9a-f-]{36}$/.test(run.runId) || run.marker !== "QA-RUN:" + run.runId) fail();
  mkdirSync(root, { recursive: true });
  const directory = join(root, run.runId);
  try { mkdirSync(directory); } catch { fail(); }
  const persist = (name, value) => {
    let fd;
    try {
      fd = openSync(join(directory, name), "wx", 0o600);
      writeFileSync(fd, JSON.stringify(value) + "\n"); fsyncSync(fd);
    } catch { fail(); } finally { if (fd !== undefined) closeSync(fd); }
  };
  persist("manifest.json", { version: 1, runId: run.runId, marker: run.marker, projectRef: target.projectRef });
  let sequence = 0, failed = false;
  const inventory = new Map(), pending = new Set();
  return Object.freeze({
    directory,
    record(kind, value = {}) {
      if (!kinds.has(kind)) fail();
      // Explicit allowlist drops any response snapshot or caller-added secret.
      const row = kind === "customer-phone" ? { status: value.status } : Object.fromEntries(["table", "id", "column", "marker", "confirmed", "attemptKey", "order_number", "owner", "projectRef", "runId"]
        .filter(key => Object.hasOwn(value, key)).map(key => [key, value[key]]));
      if (kind === "customer-phone" && !["present", "absent"].includes(row.status)) fail();
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
      for (const key of ["id", "owner", "runId", "attemptKey"]) {
        if (key in row && (typeof row[key] !== "string" || !uuid.test(row[key]))) fail();
      }
      if ("projectRef" in row && row.projectRef !== target.projectRef) fail();
      if ("runId" in row && row.runId !== run.runId) fail();
      if ("marker" in row && ![run.marker, run.sku].includes(row.marker)) fail();
      if ("table" in row && !["customers", "products", "delivery_zones", "orders"].includes(row.table)) fail();
      if ("column" in row && !["notes", "sku", "customer_note"].includes(row.column)) fail();
      if ("confirmed" in row && typeof row.confirmed !== "boolean") fail();
      if ("order_number" in row && (typeof row.order_number !== "string" || !/^[A-Za-z0-9-]{1,80}$/.test(row.order_number))) fail();
      persist(String(++sequence).padStart(6, "0") + ".json", { kind, ...row });
      const key = row.table + ":" + row.id;
      if (kind === "prepared") inventory.set(key, { ...row, confirmed: false });
      if (kind === "confirmed" || kind === "order-confirmed") inventory.set(key, row);
      if (kind === "order-pending") pending.add(row.attemptKey);
      if (kind === "order-confirmed") pending.delete(row.attemptKey);
      if (kind === "auth-created") inventory.set("auth:" + row.id, { table: "auth", id: row.id });
      if (kind === "auth-deleted") inventory.delete("auth:" + row.id);
      if (kind === "cleanup") inventory.delete(key);
      if (kind === "failed") failed = true;
    },
    get inventory() { return structuredClone([...inventory.values()]); },
    assertComplete() {
      if (failed || inventory.size || pending.size) throw new Error("BLOCKED: journal.unresolved-fixtures");
    },
  });
}
