import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const jobs = [["lint","npm run lint"],["types","npx --no-install tsc --noEmit -p ."],["unit","npx --no-install vitest run"],["i18n","npm run i18n:check"],["schema","npm run schema:check"],["diff","git diff --check"]];
const run = ([name,command]) => new Promise(resolve => {
  const log = fs.openSync("docs/qa/ADM-03/" + name + ".log","w");
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };
  if (name === "build") env.NODE_OPTIONS = (env.NODE_OPTIONS ?? "") + ' --import "' + pathToFileURL(path.resolve("docs/qa/ADM-03/offline-network.mjs")).href + '"';
  const p = spawn("cmd.exe", ["/d","/s","/c",command], { stdio:["ignore",log,log], windowsHide:true, env });
  p.on("close",code => {fs.closeSync(log);console.log(name+": "+code);resolve({name,command,exitCode:code,...(name==="build"?{network:"blocked by offline-network.mjs"}:{})});});
});
const results=await Promise.all(jobs.map(run));
fs.writeFileSync("docs/qa/ADM-03/gates.json",JSON.stringify(results,null,2)+"\n");
results.push(await run(["build","npm run build"]));
fs.writeFileSync("docs/qa/ADM-03/gates.json",JSON.stringify(results,null,2)+"\n");
process.exitCode=results.some(r=>r.exitCode!==0)?1:0;
