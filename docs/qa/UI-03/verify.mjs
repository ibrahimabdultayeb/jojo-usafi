import { spawnSync } from "node:child_process";
import fs from "node:fs";
const commands=["npm run typecheck","npm run lint","npm test","npm run i18n:check"];
const results=commands.map(command=>{
 const result=spawnSync(command,{shell:true,encoding:"utf8"});
 const output=result.stdout+result.stderr;
 console.log(command+" -> "+result.status);
 if(result.status!==0)console.log(output);
 return {command,exitCode:result.status,output};
});
fs.writeFileSync("docs/qa/UI-03/check-results.json",JSON.stringify(results,null,2));
if(results.some(r=>r.exitCode!==0))process.exit(1);
