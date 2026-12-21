// Compile only the two fixtures. No Next server, .env files or remote assets.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";

export const output = resolve("tmp/overview-charts-offline");
const here = fileURLToPath(new URL(".", import.meta.url));
const options = {
  configFile: false, envDir: false, publicDir: false, logLevel: "error",
  resolve: { alias: { "@": resolve("src"), "chart-test": here } },
  oxc: { jsx: { runtime: "automatic" } },
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
};

export async function render() {
  mkdirSync(output, { recursive: true });
  const ssr = resolve(output, "render.jsx"), mount = resolve(output, "hydrate.jsx");
  const entry = 'import { Fixture } from "chart-test/fixture.tsx";\n';
  writeFileSync(ssr, entry + 'import { renderToString } from "react-dom/server";\n' +
    'export const html = cases => renderToString(<Fixture cases={cases}/>);');
  writeFileSync(mount, entry + 'import { hydrateRoot } from "react-dom/client";\n' +
    'const root = document.getElementById("root");\n' +
    'hydrateRoot(root, <Fixture cases={root.hasAttribute("data-cases")}/>, ' +
    '{onRecoverableError: error => console.error(error.message)});');
  await build({ ...options, build: {
    ssr, outDir: output, emptyOutDir: false,
    rollupOptions: { output: { entryFileNames: "render.mjs" } },
  } });
  const { html } = await import(pathToFileURL(resolve(output, "render.mjs")).href);
  const result = await build({ ...options, build: {
    write: false, cssCodeSplit: false,
    lib: { entry: mount, formats: ["iife"], name: "ChartKit" },
  } });
  const files = [result].flat().flatMap(r => r.output);
  const js = files.find(f => f.type === "chunk").code.replaceAll("</script", "<\\/script");
  const css = files.find(f => f.fileName.endsWith(".css")).source;
  const notice = readFileSync("THIRD_PARTY_NOTICES.md", "utf8");
  for (const name of ["index", "cases"]) {
    const cases = name === "cases";
    writeFileSync(resolve(output, name + ".html"), `<!doctype html><html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Jojo Usafi · Overview chart kit</title><!--${notice.slice(notice.indexOf("MIT + Commons Clause"))}-->
<style>*{box-sizing:border-box}body{margin:auto;max-width:1240px;font-family:system-ui,sans-serif}${css}</style>
</head><body><main id="root"${cases ? " data-cases" : ""}>${html(cases)}</main><script>${js}</script></body></html>`);
  }
}
