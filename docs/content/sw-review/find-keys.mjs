/**
 * Prints every dictionary key whose English or Kiswahili text matches a pattern (read only).
 *   node docs/content/sw-review/find-keys.mjs "Inayofuata|Iliyotangulia|dereva"
 */
import { loadDictionaries } from "./dictionaries.mjs";

const pattern = new RegExp(process.argv[2] ?? ".", "i");
const { en, sw } = loadDictionaries();
for (const [key, text] of sw) {
  if (pattern.test(text) || pattern.test(en.get(key) ?? "")) console.log(`${key} | ${en.get(key)} | ${text}`);
}
