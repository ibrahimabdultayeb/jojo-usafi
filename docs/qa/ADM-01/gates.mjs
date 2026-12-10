import {spawn} from "node:child_process";
import fs from "node:fs";
const jobs=[["lint","npm run lint"],["types","npx --no-install tsc --noEmit -p ."],["unit","npx --no-install vitest run"],["i18n","npm run i18n:check"],["schema","npm run schema:check"],["diff","git diff --check"]];
const results=await Promise.all(jobs.map(([name,command])=>new Promise(resolve=>{
 const log=fs.openSync("docs/qa/ADM-01/"+name+".log","w");
 const p=spawn("cmd.exe",["/d","/s","/c",command],{stdio:["ignore",log,log],windowsHide:true});
 p.on("close",code=>{fs.closeSync(log);console.log(name+": "+code);resolve({name,command,exitCode:code});});
})));
fs.writeFileSync("docs/qa/ADM-01/gates.json",JSON.stringify(results,null,2)+"\n");
process.exitCode=results.some(r=>r.exitCode!==0)?1:0;
