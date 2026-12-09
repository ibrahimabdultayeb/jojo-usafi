import { build } from "vite"; import ts from "typescript";
import path from "node:path";
import fs from "node:fs";
const root = process.cwd();
const dir = path.join(root,"docs/qa/UI-06");
await build({
 define:{"process.env.NODE_ENV":JSON.stringify("production")}, configFile:false, publicDir:false, root, base:"./", plugins:[{name:"fixture-tsx",enforce:"pre",transform(code,id){if(id.endsWith(".tsx"))return ts.transpileModule(code,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext}}).outputText;}}],
 resolve:{alias:{"@":path.join(root,"src"),"next/navigation":path.join(dir,"next-fixture.tsx"),"next/link":path.join(dir,"next-fixture.tsx"),"next/image":path.join(dir,"next-fixture.tsx")}},
 build:{outDir:path.join(root,"docs/qa/UI-06/render"),emptyOutDir:false,lib:{entry:path.join(dir,"fixture.tsx"),name:"UI01Fixture",formats:["iife"],fileName:()=>"fixture.js"},minify:false},
});
const bundle=path.join(root,"docs/qa/UI-06/render/fixture.js"); fs.writeFileSync(bundle,"/* eslint-disable */\n"+fs.readFileSync(bundle,"utf8"));fs.writeFileSync(path.join(root,"docs/qa/UI-06/render/index.html"),'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UI-06 isolated fixture</title><link rel="stylesheet" href="jojo-usafi.css"></head><body class="admin-root"><div id="root"></div><script src="fixture.js"></script></body></html>');
