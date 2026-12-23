import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

// Replay the named, signed-out owner tests without writing into their evidence.
const cases = { motion: "OWNER-DEC23-MOTION", back: "MOBILE-FIX-BACK", scroll: "SCROLL-LOCK" };
const mode = process.argv[2];
assert.ok(Object.hasOwn(cases,mode));
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL,"http://127.0.0.1:54321");
const dir=fs.mkdtempSync(path.join(fs.mkdirSync("tmp",{recursive:true})||"tmp","startup-regression-"));
try {
  const file=path.join(dir,"check.mjs");
  const original=fs.readFileSync("docs/qa/"+cases[mode]+"/check.mjs","utf8");
  assert.ok(original.includes("http://127.0.0.1:3405"));
  const code=original.replace("http://127.0.0.1:3405","http://127.0.0.1:3402")
    .replace('new URL("../REDESIGN-NAV/" + name','new URL("../../docs/qa/REDESIGN-STARTUP/" + name');
  fs.writeFileSync(file,code);
  const result=spawnSync(process.execPath,[file,...(mode==="motion"?["matrix"]:[])],{stdio:"inherit",windowsHide:true});
  if(result.error) throw result.error;
  process.exitCode=result.status??1;
} finally {
  fs.unlinkSync(path.join(dir,"check.mjs"));
  fs.rmdirSync(dir);
}
