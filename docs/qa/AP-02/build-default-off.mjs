import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
delete env.NEXT_IMAGE_OPTIMIZATION;
const guard = pathToFileURL(resolve("docs/qa/AP-02/no-service-network.mjs")).href;
env.NODE_OPTIONS = [env.NODE_OPTIONS, "--import=" + guard].filter(Boolean).join(" ");
console.log("Running npm run build with NEXT_IMAGE_OPTIMIZATION unset and service-network guard enabled.");
const result = process.platform === "win32"
  ? spawnSync("cmd.exe", ["/d", "/s", "/c", "npm run build"], { env, stdio: "inherit" })
  : spawnSync("npm", ["run", "build"], { env, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
