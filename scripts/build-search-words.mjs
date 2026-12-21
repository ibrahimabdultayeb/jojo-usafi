/**
 * Writes the safe search vocabulary used by analytics (slice S0d).
 *
 *   node scripts/build-search-words.mjs           write src/lib/analytics/generated/search-words.json
 *   node scripts/build-search-words.mjs --check   verify it is current, writing nothing
 *
 * Runs automatically before every `npm run build` (the "prebuild" script) and
 * after `npm run catalogue:build`, so new catalogue products are covered with
 * no edit to the reviewed list. Reads two files in this repository; touches no
 * network and no database.
 */

import fs from "node:fs";
import path from "node:path";
import { buildSearchWords, PATHS } from "./lib/search-words.mjs";

const ROOT = process.cwd();
const CHECK_ONLY = process.argv.includes("--check");

const listText = fs.readFileSync(path.join(ROOT, PATHS.list), "utf8");
const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, PATHS.catalogue), "utf8"));
const result = buildSearchWords(listText, catalogue);
const text = JSON.stringify(result, null, 2) + "\n";

const output = path.join(ROOT, PATHS.output);
const current = fs.existsSync(output) ? fs.readFileSync(output, "utf8").replace(/\r\n/g, "\n") : "";
const summary = `${result.reviewed.length} reviewed words, ${result.catalogue.length} more from the catalogue, ${result.never.length} never kept`;

if (CHECK_ONLY) {
  if (current !== text) {
    console.error(`${PATHS.output} is out of date. Run: npm run search-words:build`);
    process.exit(1);
  }
  console.log(`Search words are current: ${summary}.`);
} else {
  fs.mkdirSync(path.dirname(output), { recursive: true });
  if (current !== text) fs.writeFileSync(output, text);
  console.log(`Search words ${current === text ? "unchanged" : "written"}: ${summary}.`);
}
