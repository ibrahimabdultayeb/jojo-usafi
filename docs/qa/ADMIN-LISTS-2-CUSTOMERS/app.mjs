// node docs/qa/ADMIN-LISTS-2-CUSTOMERS/app.mjs build|start  (private AL2C stack, 127.0.0.1:3197)
import { env } from "./local.mjs";
import { spawnSync } from "node:child_process";
const action = process.argv[2];
if (!["start", "build"].includes(action)) throw Error("Use build or start");
const args = action === "build" ? [] : ["-H", "127.0.0.1", "-p", "3197"];
process.exitCode = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", action, ...args],
  { env, stdio: "inherit" }).status ?? 1;
