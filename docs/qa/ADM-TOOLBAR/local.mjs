import { spawnSync } from "node:child_process";
import { localStatusEnvironment } from "../../../scripts/lib/local-db-environment.mjs";
import { assertLocalContainers } from "../../../scripts/lib/local-db-containers.mjs";

export const origin = "http://127.0.0.3:3001";
export const env = localStatusEnvironment();
assertLocalContainers(env);
if (env.NEXT_PUBLIC_SUPABASE_URL !== "http://127.0.0.1:54321") throw new Error("Local Docker API required");
Object.assign(env, {NEXT_PUBLIC_SITE_URL:origin, BASE_URL:origin, QA_APP_ORIGIN:origin, NEXT_TELEMETRY_DISABLED:"1"});
const action = process.argv[2];
if (action === "start" || action === "build") {
  const args = action === "start" ? ["-H","127.0.0.3","-p","3001"] : [];
  const run = spawnSync(process.execPath, ["node_modules/next/dist/bin/next",action,...args], {
    env, stdio:"inherit", windowsHide:true,
  });
  console.log(action, run.status);
  process.exitCode = run.status ?? 1;
}
