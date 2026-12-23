/**
 * Reads the live English and Kiswahili dictionaries (and the Home page's copy) for the
 * Kiswahili review sheets (docs/content/SW-REVIEW*.md). Read only: the dictionaries are plain
 * object literals, evaluated in memory exactly as scripts/i18n-check.mjs does.
 */

import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "src", "lib", "i18n", "dictionaries");

function load(file) {
  const source = fs.readFileSync(path.join(DIR, file), "utf8");
  const body = source
    .replace(/^import[\s\S]*?;$/gm, "")
    .replace(/export const \w+(?:\s*:\s*Dictionary)?\s*=/, "return")
    .replace(/^export type[\s\S]*?;$/gm, "");
  return new Function(body)();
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
  return { en: flatten(load("en.ts")), sw: flatten(load("sw.ts")) };
}

/**
 * The Home page's own copy (src/components/home/showroom-copy.ts: `const en = {...}` and
 * `const sw: typeof en = {...}`, plain literals), e.g. the Surfex video controls. Read only.
 */
export function loadHomeCopy() {
  const source = fs.readFileSync(path.join(process.cwd(), "src", "components", "home", "showroom-copy.ts"), "utf8");
  const body = source
    .replace(/^import[\s\S]*?;$/gm, "")
    .replace(/const sw\s*:\s*typeof en\s*=/, "const sw =")
    .replace(/export function[\s\S]*$/, "return { en, sw };");
  const { en, sw } = new Function(body)();
  return { en: flatten(en), sw: flatten(sw) };
}
