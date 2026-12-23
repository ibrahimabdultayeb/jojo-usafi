import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import path from "node:path";
import { execFileSync } from "node:child_process";
import ts from "typescript";

const root = new URL("./",import.meta.url);
const combined = process.argv[2] === "combined";
const phase = combined ? "combined" : "after";
const before = combined ? "413fa9fa56ba1eed2462d0b079e68fcac61c2189" : "ca777460";
const directory = "src/lib/i18n/dictionaries";
const load = createRequire(import.meta.url);
function dictionary(file, original) {
  const filename = path.posix.join(directory,file+".ts");
  const source = original ? execFileSync("git",["show",before+":"+filename],{encoding:"utf8"}) : fs.readFileSync(filename,"utf8");
  const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}});
  const exports={};
  new Function("exports","require",outputText)(exports,id=>id.startsWith("./")?dictionary(id.slice(2),original):load(id));
  return exports;
}
const original={}, current={};
for(const lang of ["en","sw"]) {
  original[lang]=dictionary(lang,true)[lang];
  current[lang]=dictionary(lang,false)[lang];
  assert.deepEqual(current[lang],original[lang],lang+" words changed");
  const { words } = dictionary("storefront-"+lang,false);
  for (const [key,value] of Object.entries(words)) {
    if (key === "adminCatalogue") {
      assert.deepEqual(Object.keys(value).sort(), ["reload", "slow"]);
      for (const [k,v] of Object.entries(value)) assert.equal(v,original[lang][key][k]);
    } else assert.deepEqual(value,original[lang][key],lang+" "+key);
  }
}
console.log("Full EN and SW dictionaries match", before);
if (process.argv.includes("--words-only")) process.exit(0);
const report = JSON.parse(fs.readFileSync(new URL(phase+"-summary.json",root)));
const observed = fs.readFileSync(new URL(phase+".jsonl", root), "utf8").trim().split("\n").map(JSON.parse);
const pages = { home: "/", shop: "/shop", product: "/product/ozone-liquid-laundry-detergent-white-breeze-1500ml", cart: "/cart", checkout: "/checkout", track: "/track-order" };
for(const [route, {required}] of Object.entries(report.routes)) {
  const lang=route.split(" ")[0],other=lang==="en"?"sw":"en";
  const name = route.split(" ")[1];
  const files = new Set(required.map(([file]) => file));
  for (const row of observed.filter(r => r.lang === lang && r.name === name)) {
    for (const [file] of row.chunks) files.add(decodeURIComponent(file));
  }
  const scripts = [...files].map(file => fs.readFileSync(".next/static/chunks/"+file,"utf8")).join("\n");
  const pathname = (lang === "sw" ? "/sw" : "") + (lang === "sw" && name === "home" ? "" : pages[name]);
  const response = await fetch("http://127.0.0.1:3402"+pathname, {redirect:"error"});
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes(current[lang].checkout.attempt.recoveryBody), route+" missing active words");
  for (const marker of [current[other].checkout.attempt.recoveryBody,current.en.adminCatalogue.forbiddenBody,current.sw.adminCatalogue.forbiddenBody]) {
    assert.ok(!scripts.includes(marker) && !html.includes(marker),route+" contains excluded copy");
  }
  console.log("PASS",route);
}
