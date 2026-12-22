/**
 * Builds the single, self-contained docs/design/mobile-redesign/index.html
 * from src/ (styles, wording, prototype, viewer) and data/catalogue.json.
 * The same file is the viewer (index.html) and, inside its frame, the
 * prototype (index.html?app). Works offline from disk.
 *
 *   node docs/design/mobile-redesign/tools/build.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const base = path.resolve(here, "..");
const read = f => fs.readFileSync(path.join(base, f), "utf8").replace(/^﻿/, "");
const data = read("data/catalogue.json");

// Optional captures of today's site for sizes/languages the audit did not cover.
const nowDir = path.join(base, "now");
const now = fs.existsSync(nowDir) ? fs.readdirSync(nowDir).filter(f => /^\d+x\d+_(en|sw)_[a-z]+(\.full)?\.jpg$/.test(f)).map(f => {
  const [dev, lang, rest] = f.replace(/\.jpg$/, "").split("_");
  const [screen, full] = rest.split(".");
  return { dev, lang, screen, full: !!full, src: `now/${f}`, note: "Captured 22 Dec from today's site (local build of the latest setup branch), same method as the audit." };
}) : [];
const best = Object.values(now.reduce((a, n) => { const k = `${n.dev}_${n.lang}_${n.screen}`; if (!a[k] || n.full) a[k] = n; return a; }, {}));

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Jojo Usafi · new phone & tablet shop · mockup</title>
<script>document.documentElement.className = /[?&]app\\b/.test(location.search) ? "app" : "viewer";</script>
<style>
${read("src/app.css")}
</style>
<style>
${read("src/viewer.css")}
</style>
</head>
<body>
<div id="app"></div><div id="ov"></div><div id="live" class="vh" role="status" aria-live="polite"></div>
<div id="viewer"></div>
<script>window.JOJO_DATA = ${data};
window.JOJO_NOW = ${JSON.stringify(best)};</script>
<script>
${read("src/strings.js")}
</script>
<script>
if (document.documentElement.classList.contains("app")) {
${read("src/app.js")}
} else {
${read("src/viewer.js")}
}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(base, "index.html"), html);
console.log(`index.html ${(html.length / 1024).toFixed(0)} KB, ${best.length} extra 'now' captures`);
