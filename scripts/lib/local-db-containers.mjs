import { execFileSync } from "node:child_process";
import { assertLoopback } from "./local-db-environment.mjs";
export function assertLocalContainers(env) {
  assertLoopback(env.NEXT_PUBLIC_SUPABASE_URL);
  const names = ["db", "kong", "studio", "inbucket", "analytics", "auth", "rest", "storage"].map(role => "supabase_" + role + "_jojo-usafi");
  const rows = JSON.parse(execFileSync("docker", ["inspect", ...names], { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
  for (const row of rows) {
    if (!row.State.Running || row.State.Restarting || (row.State.Health && row.State.Health.Status !== "healthy")) {
      throw new Error("BLOCKED: local container not healthy: " + row.Name);
    }
    for (const list of Object.values(row.NetworkSettings.Ports ?? {})) {
      if (list?.some(binding => binding.HostIp !== "127.0.0.1")) throw new Error("BLOCKED: local container port exposed beyond loopback");
    }
  }
}
