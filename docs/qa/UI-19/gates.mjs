import fs from "node:fs";
import {spawnSync} from "node:child_process";
const out="docs/qa/UI-19",gates=[],phase=process.argv[2]??"after";
while(!JSON.parse(fs.readFileSync(out+"/"+phase+"-mobile.json","utf8")).complete)await new Promise(r=>setTimeout(r,2000));
const commands=["node docs/qa/UI-19/summary.mjs "+phase,"npm run lint","npx tsc --noEmit -p .","npx vitest run","npm run i18n:check","git diff --check","node docs/qa/SEO-03/check.mjs","node docs/qa/UI-19/focused.mjs","node docs/qa/UI-19/loaders.mjs","node docs/qa/UI-19/geometry.mjs","node docs/qa/UI-18/check.mjs","node docs/qa/QA-02/sweep.mjs"];
for(let i=0;i<commands.length;i++){
console.log("RUN",commands[i]);
const r=spawnSync("cmd.exe",["/d","/s","/c",commands[i]],{encoding:"utf8",timeout:900000,maxBuffer:20*1024*1024,env:{...process.env,SEO03_BASE:"http://localhost:3015",QA02_BASE:"http://localhost:3015",QA02_OUT:out}});
fs.writeFileSync(out+"/gate-"+i+".log",(r.stdout||"")+(r.stderr||""));
gates.push({command:commands[i],status:r.status,error:r.error?.message});fs.writeFileSync(out+"/gates.json",JSON.stringify(gates,null,2));console.log("EXIT",r.status);
}
fs.copyFileSync(out+"/REPORT.md",out+"/QA02-REPORT.md");
console.log("COMPLETE");
