import { spawnSync, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { assertLoopback, localStatusEnvironment, sanitizedEnvironment } from "./local-db-environment.mjs";
import { assertLocalContainers } from "./local-db-containers.mjs";
const action = process.argv[2];
try {
  if (process.argv.length !== 3 || !["start", "reset", "stop", "status"].includes(action)) {
    throw new Error("BLOCKED: use start, reset, stop or status only");
  }
  const env = action === "start" ? sanitizedEnvironment() : localStatusEnvironment();
  assertLoopback(env.NEXT_PUBLIC_SUPABASE_URL);
  if (action === "status") {
    assertLocalContainers(env);
    console.log("LOCAL healthy; loopback API " + env.NEXT_PUBLIC_SUPABASE_URL + "; database port " + new URL(env.DATABASE_URL).port);
  } else {
    if (action === "start") {
      const network = execFileSync("docker", ["network", "ls", "--filter", "name=^jojo-qa-local$", "--format", "{{.Name}}"], { env, encoding: "utf8" }).trim();
      if (!network) execFileSync("docker", ["network", "create", "-o", "com.docker.network.bridge.host_binding_ipv4=127.0.0.1", "jojo-qa-local"], { env, stdio: "pipe" });
    }
    const command = process.platform === "win32" ? "cmd.exe" : "npx";
    const tail = action === "reset" ? "db reset --local --yes --network-id jojo-qa-local" : action === "start" ? "start --network-id jojo-qa-local" : action;
    const args = process.platform === "win32" ? ["/d", "/s", "/c", "npx --no-install supabase " + tail]
      : ["--no-install", "supabase", ...tail.split(" ")];
    const child = spawnSync(command, args, { env, encoding: "utf8", timeout: 600_000, maxBuffer: 16 * 1024 * 1024 });
    mkdirSync("tmp/qa03a", { recursive: true });
    writeFileSync("tmp/qa03a/" + action + ".log", (child.stdout ?? "") + (child.stderr ?? ""));
    if (child.status !== 0) throw new Error("BLOCKED: local " + action + " failed; inspect private tmp log");
    if (action !== "stop") {
      const bind = spawnSync(process.execPath, ["scripts/lib/local-db-bind.mjs"], { env, encoding: "utf8", timeout: 120_000 });
      writeFileSync("tmp/qa03a/bind.log", (bind.stdout ?? "") + (bind.stderr ?? ""));
      if (bind.status !== 0) throw new Error("BLOCKED: explicit loopback binding failed; inspect private tmp log");
      const readyEnv = localStatusEnvironment();
      let lastError;
      for (let attempt = 0; attempt < 30; attempt++) {
        try { assertLocalContainers(readyEnv); lastError = undefined; break; }
        catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 2000)); }
      }
      if (lastError) throw lastError;
    }
    console.log("LOCAL " + action + " PASS");
  }
} catch (error) {
  console.error(error.message?.startsWith("BLOCKED:") ? error.message : "BLOCKED: local stack command failed");
  process.exitCode = 1;
}
