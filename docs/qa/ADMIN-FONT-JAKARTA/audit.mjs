// Source check complements computed-style checks, including closed dialogs.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import postcss from "postcss";

const files=execFileSync("git",["ls-files","--","src/app/(admin)","src/components/admin"],{encoding:"utf8"})
  .trim().split(/\r?\n/).filter(f=>/\.(css|tsx|ts)$/.test(f) && !f.endsWith(".test.ts"));
let sheets=0, negative=0, rootFamilies=0;
const weights={};
for (const file of files) {
  const source=readFileSync(file,"utf8");
  assert.doesNotMatch(source,/manrope|archivo|spaceGrotesk/i,file);
  if(!file.endsWith(".css")){
    assert.doesNotMatch(source,/\bfont-(?:bold|black|extrabold|display|mono)\b|\btracking-tight(?:er)?\b/,file);
    assert.doesNotMatch(source,/\b(?:fontFamily|font-family)\s*[:=]|(?:fontWeight|font-weight)\s*[:=]\s*[{'" ]*(?:6[1-9]\d|[7-9]\d\d|bold)/,file);
    continue;
  }
  sheets++;
  postcss.parse(source,{from:file}).walkDecls(d=>{
    const at=file+" line "+d.source.start.line;
    if(d.prop==="font-weight" || d.prop.startsWith("--font-weight-")){
      assert.match(d.value,/^(400|500|600)$/,at);
      if(d.prop==="font-weight") weights[d.value]=(weights[d.value]??0)+1;
    }
    if(d.prop==="font-family" && d.value!=="inherit"){
      assert.equal(d.value.replace(/\s+/g,""),"var(--font-admin),sans-serif",at);
      rootFamilies++;
    }
    if(d.prop==="font") assert.equal(d.value,"inherit",at);
    if(d.prop==="letter-spacing" && d.value.startsWith("-")){
      assert.equal(d.value,"-0.01em",at);
      negative++;
    }
  });
}
assert.equal(rootFamilies,1);
assert(sheets>0 && negative>0);
console.log({files:files.length,sheets,rootFamilies,weights,negative});
