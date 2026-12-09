// Offline diagnostic only: normalize the generated contract IN MEMORY.
// The actual npm run schema:check remains failed on this CRLF checkout.
// No original file is edited, and no database or network API is invoked.
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";

const read = fs.readFileSync;
fs.readFileSync = function (path, ...args) {
  const result = read.call(this, path, ...args);
  if (String(path).replaceAll("\\", "/").endsWith("/src/lib/supabase/database.types.ts")
      && typeof result === "string") {
    console.log("Diagnostic: normalizing generated contract CRLF to LF in memory only.");
    return result.replaceAll("\r\n", "\n");
  }
  return result;
};
syncBuiltinESMExports();
await import("../../../scripts/schema-check.mjs");
