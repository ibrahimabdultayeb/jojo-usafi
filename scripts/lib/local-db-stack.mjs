import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { assertLoopback, localStatusEnvironment, sanitizedEnvironment } from "./local-db-environment.mjs";
const action = process.argv[2];
try {
  if (process.argv.length !== 3 || !["start", "reset", "stop", "status"].includes(action)) {
    throw new Error("BLOCKED: use start, reset, stop or status only");
  }
  const env = action === "start" ? sanitizedEnvironment() : localStatusEnvironment();
  assertLoopback(env.NEXT_PUBLIC_SUPABASE_URL);
  if (action === "status") {
    console.log("LOCAL API " + env.NEXT_PUBLIC_SUPABASE_URL + "; database port " + new URL(env.DATABASE_URL).port);
  } else {
    const command = process.platform === "win32" ? "cmd.exe" : "npx";
    const tail = action === "reset" ? "db reset --local --yes --network-id jojo-qa-local" : action === "start" ? "start --network-id jojo-qa-local" : action;
    const args = process.platform === "win32" ? ["/d", "/s", "/c", "npx --no-install supabase " + tail]
      : ["--no-install", "supabase", ...tail.split(" ")];
    const child = spawnSync(command, args, { env, encoding: "utf8", timeout: 600_000, maxBuffer: 16 * 1024 * 1024 });
    mkdirSync("tmp/qa03a", { recursive: true });
    writeFileSync("tmp/qa03a/" + action + ".log", (child.stdout ?? "") + (child.stderr ?? ""));
    if (child.status !== 0) throw new Error("BLOCKED: local " + action + " failed; inspect private tmp log");
    console.log("LOCAL " + action + " PASS");
  }
} catch (error) {
  console.error(error.message?.startsWith("BLOCKED:") ? error.message : "BLOCKED: local stack command failed");
  process.exitCode = 1;
}
