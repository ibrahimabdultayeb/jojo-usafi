import {spawnSync,execFileSync} from "node:child_process";
import fs from "node:fs";
import assert from "node:assert/strict";
assert.equal(execFileSync("git",["diff","aa9c146","--","src"],{encoding:"utf8"}),"","Application/protected files changed");
const results=[];
for(const command of ["npm run lint","npx tsc --noEmit -p .","npx vitest run","git diff --check"]){
 const r=spawnSync(command,{shell:true,encoding:"utf8",maxBuffer:10*1024*1024});
 results.push({command,status:r.status,output:((r.stdout??"")+(r.stderr??"")).replace(/\u001b\[[0-9;]*m/g,"")});console.log(command,r.status);
}
fs.writeFileSync("docs/qa/AP-05/gates.json",JSON.stringify(results,null,2));
assert.ok(results.every(r=>r.status===0));
