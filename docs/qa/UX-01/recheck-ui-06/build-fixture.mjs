// UX-01d: build the isolated catalogue-state fixture from MAIN's current source into this folder.
// Same Vite recipe as docs/qa/UI-01/build-fixture.mjs; entry is docs/qa/UI-06/fixture.tsx (the UI-01
// fixture plus a "signed-out" state), read-only. Output: docs/qa/UX-01/recheck-ui-06/render/ (git-ignored).
// Usage (repo root): node docs/qa/UX-01/recheck-ui-06/build-fixture.mjs
import { build } from "vite";
import ts from "typescript";
import path from "node:path";
import fs from "node:fs";

const root = process.cwd();
const src = path.join(root, "docs/qa/UI-06");
const out = path.join(root, "docs/qa/UX-01/recheck-ui-06/render");
await build({
  logLevel: "warn",
  define: { "process.env.NODE_ENV": JSON.stringify("production") }, configFile: false, publicDir: false, root, base: "./",
  plugins: [{ name: "fixture-tsx", enforce: "pre", transform(code, id) { if (id.endsWith(".tsx")) return ts.transpileModule(code, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext } }).outputText; } }],
  resolve: { alias: { "@": path.join(root, "src"), "next/navigation": path.join(src, "next-fixture.tsx"), "next/link": path.join(src, "next-fixture.tsx"), "next/image": path.join(src, "next-fixture.tsx") } },
  build: { outDir: out, emptyOutDir: true, lib: { entry: path.join(src, "fixture.tsx"), name: "UX01dFixture", formats: ["iife"], fileName: () => "fixture.js" }, minify: false },
});
const css = fs.readdirSync(out).find((f) => f.endsWith(".css"));
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UX-01d fixture (main)</title><link rel="stylesheet" href="${css}"></head><body class="admin-root"><div id="root"></div><script src="fixture.js"></script></body></html>`);
console.log(`built ${out} (css: ${css})`);
