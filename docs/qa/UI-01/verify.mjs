import { spawnSync } from "node:child_process";
import fs from "node:fs";
const results=[];
for(const name of ["typecheck","lint","test","i18n:check"]){
 const args=name==="test"?["test"]:["run",name];
 const result=spawnSync("npm.cmd",args,{shell:true,encoding:"utf8"});
 const output=result.stdout+result.stderr;
 fs.writeFileSync("docs/qa/UI-01/"+name.replace(":","-")+".log",output);
 results.push({command:"npm "+args.join(" "),exitCode:result.status});
 console.log("npm "+args.join(" ")+": "+result.status);
}
fs.writeFileSync("docs/qa/UI-01/check-results.json",JSON.stringify(results,null,2));
if(results.some(r=>r.exitCode!==0))process.exit(1);
