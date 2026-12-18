import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import NamedOrderSequencer from "./tests/db/sequencer";
import { assertLocalEnvironment } from "./scripts/lib/local-db-environment.mjs";

assertLocalEnvironment();
export default defineConfig({
  test: {
    include: ["tests/db/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/db/local-global-setup.ts"],
    setupFiles: ["tests/db/local-network-setup.ts"],
    fileParallelism: false,
    sequence: { shuffle: false, concurrent: false, sequencer: NamedOrderSequencer },
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
  resolve: { alias: {
    "@": fileURLToPath(new URL("./src", import.meta.url)),
    "server-only": fileURLToPath(new URL("./tests/db/server-only.stub.ts", import.meta.url)),
    "./worker-context": fileURLToPath(new URL("./tests/db/local-worker-context.ts", import.meta.url)),
  } },
});
