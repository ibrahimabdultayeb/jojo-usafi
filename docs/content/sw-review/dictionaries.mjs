/**
 * Reads the live English and Kiswahili dictionaries (and the Home page's copy) for the
 * Kiswahili review sheets (docs/content/SW-REVIEW*.md). Read only, and loaded the same way as
 * scripts/i18n-check.mjs: each file is transpiled in memory, and only its own local imports are
 * followed (en.ts / sw.ts compose storefront-*.ts and shared-*.ts).
 */

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const DIR = path.join(process.cwd(), "src", "lib", "i18n", "dictionaries");

/** One TypeScript module, its local `./name` imports resolved beside it. Type-only imports vanish. */
function loadModule(file) {
  const source = fs.readFileSync(file, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, id => {
    if (!/^\.\/[a-z-]+$/.test(id)) throw new Error(`Unexpected import ${id} in ${file}`);
    return loadModule(path.join(path.dirname(file), id.slice(2) + ".ts"));
  });
  return exports;
}

function load(name) {
  const dictionary = loadModule(path.join(DIR, `${name}.ts`))[name];
  if (!dictionary) throw new Error(`Missing ${name} dictionary`);
  return dictionary;
}

/** Every string (or string inside an array) by its dotted key, e.g. "adminProgress.page.title". */
export function flatten(value, prefix = "", out = new Map()) {
  if (typeof value === "string") out.set(prefix, value);
  else if (Array.isArray(value)) value.forEach((item, index) => flatten(item, `${prefix}.${index}`, out));
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) flatten(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

export function loadDictionaries() {
  return { en: flatten(load("en")), sw: flatten(load("sw")) };
}

/** The Home page's own copy (src/components/home/showroom-copy.ts), e.g. the Surfex video controls. */
export function loadHomeCopy() {
  const { showroomCopy } = loadModule(path.join(process.cwd(), "src", "components", "home", "showroom-copy.ts"));
  return { en: flatten(showroomCopy("en")), sw: flatten(showroomCopy("sw")) };
}
