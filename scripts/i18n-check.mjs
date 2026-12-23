/**
 * Verifies every language ships the same set of copy keys, that no string was
 * left untranslated by accident, and that placeholders match across languages.
 *
 *   node scripts/i18n-check.mjs
 *
 * TypeScript already forces the Kiswahili dictionary to satisfy the English
 * shape. This adds the checks the type system cannot make: identical arrays
 * lengths, matching `{placeholders}`, and copy that is still English on the
 * Kiswahili side.
 *
 * WHAT IS COVERED (CONTENT-02). The main dictionaries, AND the other modules
 * that hold live customer-facing copy outside them — listed in COPY_MODULES.
 * Add a module there when copy moves out of the dictionaries; a copy source
 * this script does not know about is a copy source nobody checks.
 *
 * READ ONLY. Files are read from disk and evaluated in memory. Nothing is
 * written, and no network or database is touched.
 */

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const ROOT = process.cwd();
const DIR = path.join(ROOT, "src", "lib", "i18n", "dictionaries");

/**
 * The dictionaries are plain object literals, so they can be read without a
 * TypeScript build step: strip the imports, types and `export`, then evaluate.
 */
function loadDictionary(file, name) {
  // The canonical dictionaries compose their storefront and shared labels.
  // Load only local translation modules, with TypeScript erased in memory.
  function loadLocal(filename) {
    const source = fs.readFileSync(path.join(DIR, filename), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    });
    const exports = {};
    new Function("exports", "require", outputText)(exports, id => {
      if (!/^\.\/[a-z-]+$/.test(id)) throw new Error("Unexpected dictionary import " + id);
      return loadLocal(id.slice(2) + ".ts");
    });
    return exports;
  }
  const dictionary = loadLocal(file)[path.basename(file, ".ts")];
  if (!dictionary) throw new Error("Missing " + name + " dictionary");
  return dictionary;
}

/**
 * Copy modules outside the dictionaries. Each is transpiled in memory and must
 * be self-contained: type-only imports are fine (they vanish), a runtime import
 * fails loudly rather than being guessed at.
 */
const COPY_MODULES = [
  {
    prefix: "showroom",
    file: "src/components/home/showroom-copy.ts",
    pick: (exported) => ({ en: exported.showroomCopy("en"), sw: exported.showroomCopy("sw") }),
  },
  {
    prefix: "badges",
    file: "src/lib/catalogue/labels.ts",
    pick: (exported) => ({ en: exported.BADGE_LABELS.en, sw: exported.BADGE_LABELS.sw }),
  },
  {
    // CONTENT-07: category names keyed by slug (UX-02 K-1).
    prefix: "categories",
    file: "src/lib/catalogue/category-labels.ts",
    pick: (exported) => ({ en: exported.CATEGORY_LABELS.en, sw: exported.CATEGORY_LABELS.sw }),
  },
];

function loadCopyModule({ file, pick }) {
  const source = fs.readFileSync(path.join(ROOT, file), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    fileName: file,
  });
  const loaded = { exports: {} };
  const refuse = (id) => {
    throw new Error(`${file} imports "${id}" at runtime; copy modules must be self-contained`);
  };
  try {
    new Function("module", "exports", "require", outputText)(loaded, loaded.exports, refuse);
    return pick(loaded.exports);
  } catch (error) {
    throw new Error(`could not read ${file}: ${error.message}`);
  }
}

function flatten(value, prefix = "", out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, value);
    value.forEach((item, i) => {
      if (typeof item === "string") out.set(`${prefix}[${i}]`, item);
      else flatten(item, `${prefix}[${i}]`, out);
    });
    return out;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      flatten(child, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  out.set(prefix, value);
  return out;
}

function placeholders(value) {
  if (typeof value !== "string") return [];
  return [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}

/**
 * Copy that is legitimately identical in both languages: proper nouns, the
 * language self-labels, placeholder formats and phrases Kiswahili already owns.
 */
const SHARED_ON_PURPOSE = new Set([
  "header.cart",
  "footer.company",
  "checkout.fullNamePlaceholder",
  "checkout.phonePlaceholder",
  "contact.whatsappTitle",
  "track.orderNumberPlaceholder",
  "track.phonePlaceholder",
  "language.continueEnglish",
  "language.continueSwahili",
  "product.photoAlt",
  // The store's name, used as the closing band's label in both languages.
  "showroom.closeLabel",
  // Tagged-link places that are product names (S14). The analytics plan's glossary
  // keeps "WhatsApp Status" as is in Kiswahili.
  "journey.campaigns.wa-status",
  "journey.campaigns.tiktok",
  "journey.campaigns.facebook",
]);

const problems = [];

/** Compare one English/Kiswahili pair. Returns its key count (array items excluded). */
function compare(en, sw, prefix = "") {
  const flatEn = flatten(en, prefix);
  const flatSw = flatten(sw, prefix);

  for (const key of flatEn.keys()) {
    if (!flatSw.has(key)) problems.push(`missing in sw: ${key}`);
  }
  for (const key of flatSw.keys()) {
    if (!flatEn.has(key)) problems.push(`extra in sw (not in en): ${key}`);
  }

  for (const [key, value] of flatEn) {
    const other = flatSw.get(key);
    if (other === undefined) continue;

    if (Array.isArray(value)) {
      if (!Array.isArray(other) || other.length !== value.length) {
        problems.push(`array length differs: ${key} (en ${value.length}, sw ${other?.length})`);
      }
      continue;
    }

    if (typeof value !== "string") continue;

    if (typeof other !== "string") {
      problems.push(`type differs: ${key}`);
      continue;
    }

    if (!other.trim()) problems.push(`empty translation: ${key}`);

    const a = placeholders(value).join(",");
    const b = placeholders(other).join(",");
    if (a !== b) problems.push(`placeholders differ: ${key} (en {${a}}, sw {${b}})`);

    if (value === other && !SHARED_ON_PURPOSE.has(key) && /[a-z]{4}/i.test(value)) {
      problems.push(`untranslated (identical to English): ${key} — "${value}"`);
    }
  }

  return [...flatEn.keys()].filter((k) => k !== prefix && !k.includes("[")).length;
}

const counts = [];

const en = await loadDictionary("en.ts", "English");
const sw = await loadDictionary("sw.ts", "Kiswahili");
counts.push(["dictionaries", compare(en, sw)]);

for (const spec of COPY_MODULES) {
  const pair = loadCopyModule(spec);
  counts.push([spec.prefix, compare(pair.en, pair.sw, spec.prefix)]);
}

const keyCount = counts.reduce((total, [, count]) => total + count, 0);
const breakdown = counts.map(([name, count]) => `${name} ${count}`).join(", ");

if (problems.length) {
  console.error("i18n check failed:\n");
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`\n${problems.length} problem(s) across ${keyCount} keys (${breakdown}).`);
  process.exit(1);
}

console.log(`i18n check passed — ${keyCount} keys (${breakdown}), en + sw in sync.`);
