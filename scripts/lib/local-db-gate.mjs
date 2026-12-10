import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { localStatusEnvironment, assertLoopback } from "./local-db-environment.mjs";

import { assertLocalContainers } from "./local-db-containers.mjs";

try {
  const env = localStatusEnvironment();
  assertLoopback(env.NEXT_PUBLIC_SUPABASE_URL);
  assertLocalContainers(env);
  if (process.argv.length > 2) throw new Error("BLOCKED: local runner accepts no arguments");
  mkdirSync("tmp/qa03a", { recursive: true });
  const child = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run",
    "--config", "vitest.db.local.config.ts", "--reporter=default", "--reporter=json",
    "--outputFile.json=tmp/qa03a/results.json"], { env, stdio: "inherit" });
  process.exitCode = child.status ?? 1;
} catch (error) {
  console.error(error.message?.startsWith("BLOCKED:") ? error.message : "BLOCKED: local runner failed");
  process.exitCode = 1;
}
