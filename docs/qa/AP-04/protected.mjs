import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert/strict";
const reserved=new Set(["Spinner.tsx","PageLoading.tsx","LoadingLink.tsx","SubmitButton.tsx","AddToCartControl.tsx","Header.tsx","LanguageSwitcher.tsx","FilterTabs.tsx","GlideSelect.tsx","loading.tsx"]);
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const files=walk("src").filter(p=>reserved.has(path.basename(p))||path.basename(p).startsWith("LatticeLoader."));
files.push("next.config.ts","package.json","package-lock.json");
const hashes=Object.fromEntries(files.sort().map(p=>[p.replaceAll("\\","/"),crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")]));
const output="docs/qa/AP-04/protected.json";
if(process.argv[2]==="record")fs.writeFileSync(output,JSON.stringify(hashes,null,2)+"\n");
else {assert.deepEqual(hashes,JSON.parse(fs.readFileSync(output,"utf8")));console.log("PASS: protected files, image policy and application dependencies unchanged");}
