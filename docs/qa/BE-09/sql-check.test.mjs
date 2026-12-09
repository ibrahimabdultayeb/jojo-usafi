import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { readFileSync,readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root=new URL("../../../",import.meta.url);
test("both in-memory checker modes include all dev SQL and leave inputs unchanged",()=>{
 const paths=["supabase/dev-only/","supabase/migrations/"].flatMap(dir=>
   readdirSync(new URL(dir,root)).filter(f=>f.endsWith(".sql")).map(f=>dir+f));
 const before=paths.map(p=>readFileSync(new URL(p,root)));
 for(const args of [[],["--diagnostic"]]) {
   const result=spawnSync(process.execPath,[
     fileURLToPath(new URL("./sql-check.mjs",import.meta.url)),...args],
     {cwd:fileURLToPath(root),encoding:"utf8"});
   assert.equal(result.status,0,result.stdout+result.stderr);
   assert.match(result.stdout,/including 4 unapplied dev-only files/);
   assert.match(result.stdout,/28 migrations, 506 statements/);
   assert.match(result.stdout,/STATIC ONLY/);
 }
 paths.forEach((p,i)=>assert.deepEqual(readFileSync(new URL(p,root)),before[i]));
});
