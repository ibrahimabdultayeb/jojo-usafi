// Offline only. Feed dev-only SQL to the existing static checker IN MEMORY.
// This is not a PostgreSQL or PL/pgSQL compiler and executes no SQL.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../../../", import.meta.url));
const dir = path.join(root, "supabase", "dev-only");
const originals = { read: fs.readFileSync, list: fs.readdirSync };
const files = originals.list(dir).filter(n => n.endsWith(".sql")).sort();
fs.readdirSync = function (p, ...args) {
  const result = originals.list.call(this, p, ...args);
  if (path.resolve(String(p)) === path.join(root, "supabase", "migrations")) {
    return [...result, ...files.map(n => "99999999999999_be09_" + n)];
  }
  return result;
};
fs.readFileSync = function (p, ...args) {
  const name = path.basename(String(p));
  if (name.startsWith("99999999999999_be09_")) {
    return originals.read.call(this, path.join(dir, name.slice("99999999999999_be09_".length)), ...args);
  }
  return originals.read.call(this, p, ...args);
};
syncBuiltinESMExports();
console.log("BE-09: including " + files.length + " unapplied dev-only files in static checks.");
await import(process.argv.includes("--diagnostic")
  ? "../BE-01/schema-lf-diagnostic.mjs" : "../../../scripts/schema-check.mjs");
