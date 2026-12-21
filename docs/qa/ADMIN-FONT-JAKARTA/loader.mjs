// The original runner writes beside itself. Run a byte-identical temporary
// copy so the reviewed loader screenshots and JSON remain unchanged.
import { copyFile, mkdir, mkdtemp, readFile, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL(".",import.meta.url));
const temp=await mkdtemp("tmp/jakarta-loader-");
const dir=join(temp,"ADMIN-LOADER-CLEAN");
await mkdir(dir);
for(const file of ["local-admin.mjs","ADMIN-LOADER-CLEAN/verify.mjs"]){
  const src=join(root,"..",file), dest=join(temp,file);
  await copyFile(src,dest);
  assert((await readFile(src)).equals(await readFile(dest)));
}
const run=spawnSync(process.execPath,[join(dir,"verify.mjs")],{stdio:"inherit",windowsHide:true});
assert.equal(run.status,0);
const result=JSON.parse(await readFile(join(dir,"after.json"),"utf8"));
assert.equal(result.length,49);
await mkdir(join(root,"loader"),{recursive:true});
for(const name of await readdir(dir)) if(/^after.*\.(json|png)$/.test(name)){
  await copyFile(join(dir,name),join(root,"loader",name));
}
