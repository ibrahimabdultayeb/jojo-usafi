import { build } from "vite"; import ts from "typescript";
import path from "node:path";
import fs from "node:fs";
const root = process.cwd();
const dir = path.join(root,"docs/qa/UI-07");
await build({
 define:{"process.env":JSON.stringify({NODE_ENV:"production"}),"process.env.NODE_ENV":JSON.stringify("production")}, configFile:false, publicDir:false, root, base:"./", plugins:[{name:"fixture-tsx",enforce:"pre",transform(code,id){if(id.endsWith(".tsx"))return ts.transpileModule(code,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext}}).outputText;}}],
 resolve:{alias:{"@/lib/commerce/actions":path.join(dir,"mocks.tsx"),"@/lib/cart":path.join(dir,"mocks.tsx"),"@/components/layout/ShowroomMotion":path.join(dir,"mocks.tsx"),"@/lib/ContactContext":path.join(dir,"mocks.tsx"),"@/components/ui/GlideSelect":path.join(dir,"mocks.tsx"),"@":path.join(root,"src"),"next/navigation":path.join(dir,"next-fixture.tsx"),"next/link":path.join(dir,"next-fixture.tsx"),"next/image":path.join(dir,"next-fixture.tsx")}},
 build:{outDir:path.join(root,"docs/qa/UI-07/render"),emptyOutDir:false,lib:{entry:path.join(dir,"fixture.tsx"),name:"UI01Fixture",formats:["iife"],fileName:()=>"fixture.js"},minify:false},
});
const bundle=path.join(root,"docs/qa/UI-07/render/fixture.js"); fs.writeFileSync(bundle,"/* eslint-disable */\n"+fs.readFileSync(bundle,"utf8"));fs.writeFileSync(path.join(root,"docs/qa/UI-07/render/index.html"),'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UI-07 isolated fixture</title><link rel="stylesheet" href="jojo-usafi.css"></head><body><div id="root"></div><script src="fixture.js"></script></body></html>');
