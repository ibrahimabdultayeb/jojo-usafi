// Database tests for this step, against the private AL2C stack only (see local.mjs).
// Run from the repository root: npx vitest run --config docs/qa/ADMIN-LISTS-2-CUSTOMERS/vitest.config.mts
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

const root = new URL("../../../", import.meta.url);
export default defineConfig({
  root: fileURLToPath(root),
  test: {
    include: ["docs/qa/ADMIN-LISTS-2-CUSTOMERS/*.test.ts"],
    environment: "node",
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
  resolve: { alias: {
    "@": fileURLToPath(new URL("src", root)),
    "server-only": fileURLToPath(new URL("tests/db/server-only.stub.ts", root)),
  } },
});
