/**
 * Builds the owner's Kiswahili review sheet from TODAY's dictionaries.
 *
 *   node docs/content/sw-review/build-sw-review.mjs
 *
 * Writes docs/content/SW-REVIEW.md and docs/content/SW-REVIEW.csv. Reads only:
 * the two dictionaries, the reviewed search-word list and the notes in this
 * folder. It never changes an app string. Re-run it after corrections are
 * applied: fixed strings keep their rows (with the new text) until the notes
 * are updated, and strings that no longer exist drop out.
 */

import fs from "node:fs";
import path from "node:path";
import { loadDictionaries, loadHomeCopy } from "./dictionaries.mjs";
import { AREAS, areaOf } from "./selection.mjs";
import { FLAGGED, SUGGESTIONS, TOP_TEN, WRONG_MEANING, where } from "./notes.mjs";
import { LEFT_OUT, REDESIGN, REDESIGN_TITLE } from "./redesign.mjs";
import { loadMockupStrings } from "./mockup-phrases.mjs";

const ROOT = process.cwd();
const OUT_MD = path.join(ROOT, "docs", "content", "SW-REVIEW.md");
const OUT_CSV = path.join(ROOT, "docs", "content", "SW-REVIEW.csv");
const WORDS = "src/lib/analytics/search-words.txt";

const { en, sw } = loadDictionaries();

/** 0 = the meaning differs from the English, 1 = I suggest a change, 2 = the slice report asked for a look, 3 = a sentence, 4 = a short label. */
function rankOf(key, text) {
  if (WRONG_MEANING.has(key)) return 0;
  if (SUGGESTIONS[key]) return 1;
  if (FLAGGED.has(key)) return 2;
  return text.length > 40 || text.includes("{") ? 3 : 4;
}

const rows = [];
let order = 0;
for (const [key, text] of sw) {
  const area = areaOf(key);
  if (!area) continue;
  const [suggestion = "", why = ""] = SUGGESTIONS[key] ?? [];
  rows.push({
    key, area: area.id, areaTitle: area.title, slice: area.slice(key), where: where(key),
    english: en.get(key) ?? "", swahili: text, suggestion, why,
    flagged: FLAGGED.has(key), rank: rankOf(key, text), order: order++,
  });
}

/** S0d: the words marked "# check" in the reviewed search list. */
const MEANINGS = { saboni: "misspelling of \"sabuni\" (soap)" };
const searchRows = [];
fs.readFileSync(path.join(ROOT, WORDS), "utf8").split(/\r?\n/).forEach((raw, index) => {
  const match = /^([^#!][^#]*?)\s*#\s*check:?\s*(.*)$/.exec(raw);
  if (!match) return;
  const word = match[1].trim();
  const note = match[2].trim() || MEANINGS[word] || "";
  const brand = /sold in Tanzania|brand name/i.test(note);
  searchRows.push({
    key: `${WORDS} line ${index + 1}`, area: "search", areaTitle: "Search words (never shown on screen)", slice: "S0d",
    where: brand ? "Search-word list → brands" : "Search-word list → household words",
    english: note || "—", swahili: word,
    suggestion: brand ? "Delete the line if the brand is not sold in Tanzania" : "", why: "",
    flagged: true, rank: brand ? 1 : 2, order: order++,
  });
});

/* NEW 23 Dec: the storefront redesign's phrases (redesign.mjs), read live from the dictionaries
   ("app"), the Home page's copy ("home") and the approved mockup's strings.js ("mockup").
   Customer-facing; its own section. */
const mockup = loadMockupStrings(ROOT);
const home = loadHomeCopy();
const pick = (dict, key) => key.split(".").reduce((value, part) => value?.[part], dict);
const wording = {
  app: { en: key => en.get(key), sw: key => sw.get(key), label: key => key },
  home: { en: key => home.en.get(key), sw: key => home.sw.get(key), label: key => `showroom-copy.ts ${key}` },
  mockup: { en: key => pick(mockup.en, key), sw: key => pick(mockup.sw, key), label: key => `mockup ${key}` },
};
const redesignRows = REDESIGN.map((item, index) => {
  const source = wording[item.source];
  const english = source?.en(item.key);
  const current = source?.sw(item.key);
  if (typeof english !== "string" || typeof current !== "string") throw new Error(`redesign.mjs: no wording for ${item.source} ${item.key}`);
  return {
    ...item, number: `R${index + 1}`, english,
    // A mockup phrase with decided wording shows the decision (the mockup file is not changed).
    swahili: item.decided ?? current,
    keyLabel: source.label(item.key),
  };
});
// No duplicates: each key once, and no mockup row for a phrase the app already has.
{
  const keys = redesignRows.map(row => row.keyLabel);
  const repeated = keys.filter((key, index) => keys.indexOf(key) !== index);
  if (repeated.length) throw new Error(`redesign.mjs: listed twice: ${repeated.join(", ")}`);
  const listedMockup = redesignRows.filter(row => row.source === "mockup").map(row => row.key);
  const clash = listedMockup.filter(key => key in LEFT_OUT);
  if (clash.length) throw new Error(`redesign.mjs: mockup phrases the app already has are listed: ${clash.join(", ")}`);
  const appEnglish = new Set(redesignRows.filter(row => row.source !== "mockup").map(row => row.english.trim().toLowerCase()));
  const sameText = redesignRows.filter(row => row.source === "mockup" && appEnglish.has(row.english.trim().toLowerCase()));
  if (sameText.length) throw new Error(`redesign.mjs: mockup rows repeat app wording: ${sameText.map(row => row.key).join(", ")}`);
}

const all = [...rows, ...searchRows];
const areas = [...AREAS.map(area => ({ id: area.id, title: area.title })), { id: "search", title: "Search words (never shown on screen)" }]
  .map(area => ({ ...area, rows: all.filter(row => row.area === area.id).sort((a, b) => a.rank - b.rank || a.order - b.order) }))
  .filter(area => area.rows.length);
let number = 0;
for (const area of areas) for (const row of area.rows) row.number = ++number;

const cell = value => String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
const keysWhere = test => rows.filter(test).map(row => `\`${row.key}\``);
const listKeys = keys => keys.length ? keys.join(", ") : "none";
const byKey = new Map(all.map(row => [row.key, row]));

const suggested = all.filter(row => row.suggestion).length;
const flaggedCount = all.filter(row => row.flagged && !row.suggestion).length;
const dailyCount = areas.find(area => area.id === "overview")?.rows.length ?? 0;

const md = [];
md.push("# Kiswahili review sheet for the Owner", "");
md.push("One list of every Kiswahili string the analytics and admin reports flagged for a native speaker's review, " +
  "with the wording **as it is in the app today**. Generated from `src/lib/i18n/dictionaries/sw.ts` by " +
  "[`sw-review/build-sw-review.mjs`](sw-review/build-sw-review.mjs); the same rows are in " +
  "[`SW-REVIEW.csv`](SW-REVIEW.csv) for a spreadsheet. Nothing in the app was changed.", "");

md.push("## How to review", "");
md.push("1. Work through one table at a time. Each table starts with the strings I am least sure about.");
md.push("2. If the Kiswahili is right, put a ✓ in the **OK?** column.");
md.push("3. If it is wrong or awkward, write the better wording in **OK?** (or tick my suggestion if you agree with it).");
md.push("4. Keep anything in braces exactly as it is, e.g. `{count}`, `{date}`, `{name}`: the app fills those in.");
md.push("5. Hand the sheet back. A worker applies the corrections by the **Key** in the last column and re-runs this sheet.", "");
md.push("**Marks.** In the Your suggestion column, my proposed wording is in bold with the reason after it. " +
  "⚑ in the # column means the worker who wrote the string asked for it to be checked. " +
  "Each table lists first the strings whose meaning differs from the English, then my other suggestions, then the ⚑ strings, then sentences, then short labels.", "");

md.push("## How many", "");
md.push(`**${all.length} strings** in ${areas.length} tables: ${rows.length} on admin screens and ${searchRows.length} search words. ` +
  `I suggest a change for **${suggested}**; another **${flaggedCount}** were singled out by the workers. ` +
  `Separately, **${redesignRows.length} customer-facing phrases** from the 23 December storefront redesign are in [their own section](#redesign-2026-12-23).`, "");
md.push("| Table | Strings | Where it comes from |", "|---|---|---|");
for (const area of areas) {
  const slices = [...new Set(area.rows.map(row => row.slice))].sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join(", ");
  md.push(`| [${area.title}](#${area.id}) | ${area.rows.length} | ${slices} |`);
}
md.push("");

md.push("## What matters most", "");
md.push(`- **The Overview (${dailyCount} strings)** is the first page every staff member opens, and the morning briefing is read every day. Start there.`);
md.push("- **The Progress verdicts** (*Imeimarika · Kama kawaida · Imedorora · Bado ni mapema kusema*) appear on every Progress row and on the Overview card.");
md.push("- **Customers never see the admin tables.** The storefront's Kiswahili was reviewed separately (CONTENT-08); its new phrases of 23 December are the one customer-facing section below. Search words decide only which searches the analytics keep.");
md.push("- The Activity Log, Store Settings and Reports are read less often; they can wait for a second sitting.", "");

md.push(`<a id="redesign-2026-12-23"></a>`, "", `## ${REDESIGN_TITLE} (${redesignRows.length})`, "");
md.push("> **Clearly separate from the admin tables.** These are the phrases a shopper will read in the approved mobile redesign. " +
  "**app** rows are in the app now: Track Order and Contact, the merged Shop paging and product cards, the product page and the Home video controls " +
  "(keys marked `showroom-copy.ts` live in `src/components/home/showroom-copy.ts`), and the strings changed on 23 December " +
  "by the agreed fixes (Previous/Next agreeing with *ukurasa*, *msafirishaji* for the rider, *Kifungashio* for Pack Type). " +
  "**mockup** rows are new wording in the approved mockup (`docs/design/mobile-redesign/src/strings.js`) that is not in the app yet. " +
  "A phrase appears once: where the app now has a mockup phrase, only the app key is listed. " +
  "Each was checked against the glossary in `docs/qa/CONTENT-08/kiswahili-review.md` and the app's existing wording. " +
  "**Applied** means the decision is already in the app (or, for a mockup row, is the wording to use when it is built) — it still needs your ✓. " +
  "Please mark **OK?** as above.", "");
md.push(`For a native speaker who is not technical, the same shopper phrases (without the ${redesignRows.filter(row => row.audience === "admin").length} admin rows) ` +
  "are in a short sheet with pictures: [SW-REVIEW-SHOPPER.md](SW-REVIEW-SHOPPER.md), or the printable [SW-REVIEW-SHOPPER.html](SW-REVIEW-SHOPPER.html) that opens on a phone.", "");
const groups = [...new Set(redesignRows.map(row => row.group))];
for (const group of groups) {
  md.push(`**${group}**`, "");
  md.push("| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |", "|---|---|---|---|---|---|---|---|---|");
  for (const row of redesignRows.filter(item => item.group === group)) {
    const suggestion = row.suggestion ? `**${cell(row.suggestion)}**${row.why ? ` — ${cell(row.why)}` : ""}` : "";
    md.push(`| ${row.number} | ${cell(row.where)} | ${cell(row.english)} | ${cell(row.swahili)} | ${cell(row.check)} | ${cell(row.applied ?? "")} | ${suggestion} |  | \`${cell(row.keyLabel)}\` |`);
  }
  md.push("");
}
md.push(`Left out as duplicates (the app key above is the one to review): ${Object.entries(LEFT_OUT).map(([key, where]) => `mockup \`${key}\` → ${where}`).join("; ")}.`, "");

md.push("## Decisions that affect many strings", "");
md.push("Settle these first. Each answer is then applied to every key listed, so the screens agree with each other.", "");
md.push(`1. **Visits.** The Overview, alerts and some notes say *ziara*; Progress and Website Journey say *vipindi vya kutembelea*. Pick one for the measure "Visits". Strings with *ziara*: ${listKeys(keysWhere(row => /\bziara\b/i.test(row.swahili)))}.`);
md.push(`2. **Checkout.** The website's page is *Kamilisha Agizo*, but in the admin "kukamilisha agizo" already means finishing a delivered order, and customers pay on delivery, so *malipo* (payment) misleads. Website Journey calls the last step *Kutuma agizo*. Strings that say *malipo* for checkout: ${listKeys(keysWhere(row => /checkout/i.test(row.english) && /malipo/i.test(row.swahili)))}.`);
md.push(`3. **Median.** Written three ways: *muda wa kati*, *kiwango cha kati*, *wastani wa kati* (*wastani* means average). Strings: ${listKeys(keysWhere(row => /(muda|kiwango|wastani) wa kati|kiwango cha kati/i.test(row.swahili)))}.`);
md.push(`4. **Too early to tell.** Progress says *Bado ni mapema kusema*; Goals and Regular customers say *…kujua*: ${listKeys(keysWhere(row => /mapema kujua/i.test(row.swahili)))}.`);
md.push("5. **No \"sababu\" on Progress.** Because *kwa sababu* means \"because\", Progress never uses *sababu*; delivery failure reasons are *aina ya tatizo* (\"type of problem\"). Please confirm this reads naturally (Deliveries by zone and reason table).", "");

md.push("## The 10 strings that most need a native speaker", "");
md.push("| | Row | Key | Kiswahili now | Why it matters |", "|---|---|---|---|---|");
TOP_TEN.forEach(([key, reason], index) => {
  const row = byKey.get(key);
  if (row) md.push(`| ${index + 1} | ${row.number} | \`${key}\` | ${cell(row.swahili)} | ${cell(reason)} |`);
});
md.push("");

md.push("## Where these strings came from", "");
md.push("- The \"Kiswahili for native review\" sections of the analytics slice reports S1, S3–S16 and S0d in `docs/qa/`, and the matching *PENDING NATIVE REVIEW* markers in `sw.ts`.");
md.push("- Every value is today's text. Some report tables are out of date (S6's stock sentences, for example, now say *Kwa mauzo ya {pace} kwa siku…*); the sheet uses the app's current wording, and strings that no longer exist are left out.");
md.push("- The admin redesign, lists, alignment and font reports (ADMIN-UI-*, ADMIN-LISTS-ALIGN, ADMIN-FONT-JAKARTA, ADMIN-COMBINED-POLISH and others) were checked: none of them flags Kiswahili for review, so none of their strings is here.", "");

for (const area of areas) {
  md.push(`<a id="${area.id}"></a>`, "", `## ${area.title} (${area.rows.length})`, "");
  md.push("| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |", "|---|---|---|---|---|---|---|");
  for (const row of area.rows) {
    const mark = row.flagged ? " ⚑" : "";
    const suggestion = row.suggestion ? `**${cell(row.suggestion)}**${row.why ? ` — ${cell(row.why)}` : ""}` : "";
    md.push(`| ${row.number}${mark} | ${cell(row.where)} | ${cell(row.english)} | ${cell(row.swahili)} | ${suggestion} |  | \`${cell(row.key)}\` |`);
  }
  md.push("");
}

fs.writeFileSync(OUT_MD, md.join("\n"));

const quote = value => `"${String(value).replace(/"/g, '""')}"`;
const csv = [["key", "area", "english", "swahili", "suggestion"].join(",")];
for (const area of areas) {
  for (const row of area.rows) {
    const suggestion = row.suggestion ? `${row.suggestion}${row.why ? ` (${row.why})` : ""}` : "";
    csv.push([row.key, area.title, row.english, row.swahili, suggestion].map(quote).join(","));
  }
}
for (const row of redesignRows) {
  const suggestion = [row.applied ? `Applied: ${row.applied}` : "", row.suggestion ? `${row.suggestion}${row.why ? ` (${row.why})` : ""}` : ""]
    .filter(Boolean).join(" | ").replace(/\*/g, "");
  csv.push([row.keyLabel, `${REDESIGN_TITLE} · ${row.group}`, row.english, row.swahili, suggestion].map(quote).join(","));
}
// A byte-order mark so spreadsheet programs open the Kiswahili text as UTF-8.
fs.writeFileSync(OUT_CSV, "﻿" + csv.join("\r\n") + "\r\n");

console.log(`SW-REVIEW: ${all.length} strings (${rows.length} admin, ${searchRows.length} search words), ${suggested} suggestions, ${areas.length} tables; ` +
  `redesign section ${redesignRows.length} phrases (${redesignRows.filter(row => row.source !== "mockup").length} app incl. ${redesignRows.filter(row => row.source === "home").length} Home copy, ` +
  `${redesignRows.filter(row => row.source === "mockup").length} mockup; ${redesignRows.filter(row => row.audience === "admin").length} admin-only), ${redesignRows.filter(row => row.suggestion).length} suggestions.`);
