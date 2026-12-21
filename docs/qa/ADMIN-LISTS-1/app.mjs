import { env } from "./local.mjs";
import { spawnSync } from "node:child_process";
const action = process.argv[2];
if (!["dev","start","build"].includes(action)) throw Error("Use dev, build or start");
const args = action === "build" ? [] : ["-H","127.0.0.1","-p","3196"];
process.exitCode = spawnSync(process.execPath,["node_modules/next/dist/bin/next",action,...args],
  {env,stdio:"inherit"}).status ?? 1;
