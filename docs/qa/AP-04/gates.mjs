import {spawnSync} from "node:child_process";
import fs from "node:fs";
const commands=["npm run lint","npx tsc --noEmit -p .","npx vitest run","npm run i18n:check","git diff --check","node docs/qa/AP-04/protected.mjs verify","node docs/qa/SEO-03/check.mjs"];
const rows=[];
for(const command of commands){
 const result=spawnSync(command,{shell:true,encoding:"utf8",env:{...process.env,SEO03_BASE:"http://localhost:3016"},maxBuffer:20*1024*1024});
 const output=(result.stdout??"")+(result.stderr??"");
 const log="docs/qa/AP-04/gate-"+(rows.length+1)+".log";fs.writeFileSync(log,output);
 rows.push({command,exit:result.status,log});console.log(command,result.status);
}
fs.writeFileSync("docs/qa/AP-04/gates.json",JSON.stringify(rows,null,2));if(rows.some(r=>r.exit!==0))process.exitCode=1;
