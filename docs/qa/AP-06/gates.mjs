import {spawnSync,execFileSync} from "node:child_process";import fs from "node:fs";import assert from "node:assert/strict";
const protectedNames=["Header.tsx","SlideOver.tsx","CartDrawer.tsx","LoadingLink.tsx","AddToCartControl.tsx","FilterTabs.tsx","PageLoading.tsx","showroom.css","ProductCard.tsx","FilterTabs.css","CartView.tsx"];
const changed=execFileSync("git",["diff","2284236","--name-only","--","src"],{encoding:"utf8"}).trim().split("\n");
assert.ok(changed.every(p=>!protectedNames.includes(p.split("/").at(-1))&&!/LatticeLoader\./.test(p)));
const results=[];
for(const command of ["npm run lint","npx tsc --noEmit -p .","npx vitest run","npm run i18n:check","git diff --check","node docs/qa/SEO-03/check.mjs"]){
 const r=spawnSync(command,{shell:true,encoding:"utf8",maxBuffer:10*1024*1024,env:{...process.env,SEO03_BASE:"http://localhost:3016"}});
 results.push({command,status:r.status,output:((r.stdout??"")+(r.stderr??"")).replace(/\u001b\[[0-9;]*m/g,"")});console.log(command,r.status);
}fs.writeFileSync("docs/qa/AP-06/gates.json",JSON.stringify({protectedFilesUnchanged:true,changed,results},null,2));assert.ok(results.every(r=>r.status===0));
