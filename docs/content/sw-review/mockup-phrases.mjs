/**
 * Reads the approved mobile mockup's wording (docs/design/mobile-redesign/src/strings.js) without
 * running the mockup: the file is one `const STR = {...}` object literal of plain strings, so it is
 * evaluated in an empty VM context. Used by build-sw-review.mjs for the redesign phrases.
 *
 *   node docs/content/sw-review/mockup-phrases.mjs key1,key2   (prints EN | SW for a quick look)
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

export function loadMockupStrings(root = process.cwd()) {
  const source = fs.readFileSync(path.join(root, "docs", "design", "mobile-redesign", "src", "strings.js"), "utf8");
  const context = {};
  vm.runInNewContext(`${source}\nthis.STR = STR;`, context, { timeout: 1000 });
  return context.STR;
}

if ((process.argv[1] ?? "").replace(/\\/g, "/").endsWith("sw-review/mockup-phrases.mjs")) {
  const STR = loadMockupStrings();
  for (const key of (process.argv[2] ?? "").split(",").filter(Boolean)) {
    console.log(`${key} | ${JSON.stringify(STR.en[key])} | ${JSON.stringify(STR.sw[key])}`);
  }
}
