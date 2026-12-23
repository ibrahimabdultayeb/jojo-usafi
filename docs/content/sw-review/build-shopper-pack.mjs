/**
 * Builds the native reviewer's pack from TODAY's wording:
 *
 *   node docs/content/sw-review/build-shopper-pack.mjs
 *
 * Writes docs/content/SW-REVIEW-SHOPPER.md and docs/content/SW-REVIEW-SHOPPER.html (one file,
 * pictures inside, opens on a phone and prints on A4). Reads only: the dictionaries, the Home
 * copy, the approved mockup's strings, redesign.mjs (which phrases), shopper.mjs (plain words) and
 * sw-review-shopper/shots.json (pictures by capture-shopper-shots.mjs). It never changes app wording.
 *
 * Stops if a shopper-facing row of redesign.mjs is missing from shopper.mjs, listed twice, or
 * listed there but not in redesign.mjs, so the pack and SW-REVIEW's redesign section always match.
 * A picture whose wording has changed since it was taken is left out (with a warning) until
 * capture-shopper-shots.mjs is run again.
 */

import fs from "node:fs";
import path from "node:path";
import { loadDictionaries, loadHomeCopy } from "./dictionaries.mjs";
import { loadMockupStrings } from "./mockup-phrases.mjs";
import { REDESIGN } from "./redesign.mjs";
import { PLACES, QUESTIONS, SHOT_CAPTIONS, TITLE } from "./shopper.mjs";

const ROOT = process.cwd();
const DIR = path.join(ROOT, "docs", "content");
const SHOTS_DIR = "sw-review-shopper";
const { en, sw } = loadDictionaries();
const home = loadHomeCopy();
const mockup = loadMockupStrings(ROOT);
const pick = (dict, key) => key.split(".").reduce((value, part) => value?.[part], dict);
const redesign = new Map(REDESIGN.map(row => [`${row.source}:${row.key}`, row]));

/** Today's English and Kiswahili for "source:key" (a mockup row's decided wording wins). */
function wording(ref) {
  const [source, key] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
  const texts = source === "app" ? { en: en.get(key), sw: sw.get(key), label: key }
    : source === "home" ? { en: home.en.get(key), sw: home.sw.get(key), label: `showroom-copy.ts ${key}` }
    : source === "mockup" ? { en: pick(mockup.en, key), sw: redesign.get(ref)?.decided ?? pick(mockup.sw, key), label: `mockup ${key}` }
    : {};
  if (typeof texts.en !== "string" || typeof texts.sw !== "string") throw new Error(`No wording for ${ref}`);
  return texts;
}

// ---- The pack and SW-REVIEW's redesign section list the same shopper phrases.
{
  const listed = PLACES.flatMap(place => place.rows.map(row => row.ref));
  const twice = listed.filter((ref, index) => listed.indexOf(ref) !== index);
  const unknown = listed.filter(ref => !redesign.has(ref));
  const admin = listed.filter(ref => redesign.get(ref)?.audience === "admin");
  const missing = [...redesign.entries()].filter(([ref, row]) => row.audience !== "admin" && !listed.includes(ref)).map(([ref]) => ref);
  const problems = [
    twice.length && `listed twice: ${twice.join(", ")}`, unknown.length && `not in redesign.mjs: ${unknown.join(", ")}`,
    admin.length && `admin-only rows listed: ${admin.join(", ")}`, missing.length && `shopper rows missing: ${missing.join(", ")}`,
  ].filter(Boolean);
  if (problems.length) throw new Error(`shopper.mjs and redesign.mjs disagree — ${problems.join("; ")}`);
}

// ---- Text helpers. Filled-in parts are marked; a {placeholder} without a value is an error.
const escapeHtml = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inlineHtml = text => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");
const cell = text => String(text).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");

function render(text, values = {}, mark, ref) {
  return text.replace(/\{(\w+)\}/g, (whole, name) => {
    if (!(name in values)) throw new Error(`${ref}: no example value for {${name}} in shopper.mjs`);
    return mark(String(values[name]));
  });
}
/** The phrase as the reviewer sees it: inside `around` if given, placeholders filled and marked. */
function shown(row, text, mark, plain) {
  const phrase = render(plain(text), row.example, mark, row.ref);
  return row.around ? render(plain(row.around).replace("{phrase}", "\u0000"), row.example, mark, row.ref).replace("\u0000", () => phrase) : phrase;
}
const markMd = value => `**${value}**`;
const markHtml = value => `<span class="fill">${escapeHtml(value)}</span>`;

const sayFor = lang => (ref, values = {}) => render(wording(ref)[lang], values, value => value, ref);
const questions = QUESTIONS.map(question => question(sayFor("sw"), sayFor("en")));

// ---- Pictures, only while their wording is unchanged.
const manifestFile = path.join(DIR, SHOTS_DIR, "shots.json");
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, "utf8")) : { shots: {} };
const stale = [];
function picture(id) {
  const shot = manifest.shots[id];
  if (!shot) { stale.push(`${id} (not captured)`); return null; }
  const changed = Object.entries(shot.refs).filter(([ref, text]) => wording(ref).sw !== text).map(([ref]) => ref);
  if (changed.length) { stale.push(`${id} (wording changed: ${changed.join(", ")})`); return null; }
  return { id, ...shot, caption: SHOT_CAPTIONS[id] ?? "", path: `${SHOTS_DIR}/${shot.file}` };
}

// ---- The rows, numbered once for both files.
let number = 0;
const places = PLACES.map(place => ({
  ...place,
  rows: place.rows.map(row => ({ ...row, number: ++number, ...wording(row.ref) })),
}));
for (const place of places) {
  place.pictures = [...new Set(place.rows.map(row => row.shot).filter(Boolean))].map(picture).filter(Boolean);
}
const total = number;
const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const minutes = Math.max(10, Math.round((total * 25 + questions.length * 60) / 60 / 5) * 5);

const HOW = [
  `Please read the ${questions.length} questions first. They are the places where we are least sure.`,
  "Then, for each phrase: if our Kiswahili is right, tick **OK**. If it is wrong or sounds odd, write how you would say it.",
  "Parts in **bold** are filled in by the shop, such as a number or a name. Keep them, but you may move them.",
  "🔊 means the phone reads the words aloud for people who cannot see the screen. They are not shown.",
  "Write on a printout, or type in the boxes on your phone and press **Copy my answers** to paste them into WhatsApp or an email.",
];

// ---- Markdown
const md = [];
md.push("<!-- Generated by docs/content/sw-review/build-shopper-pack.mjs from the live dictionaries. Do not edit by hand: change shopper.mjs and re-run. -->", "");
md.push(`# ${TITLE}`, "");
md.push(`Made on ${date} from the shop's own word lists · ${total} phrases · about ${minutes} minutes. ` +
  "The same sheet as a page you can open on a phone or print: [SW-REVIEW-SHOPPER.html](SW-REVIEW-SHOPPER.html).", "");
md.push("Thank you for checking the new words a shopper will read in the Jojo Usafi shop. Only phrases that are new in the redesign are here.", "");
md.push("## How to help", "");
HOW.forEach((line, index) => md.push(`${index + 1}. ${line}`));
md.push("");
md.push(`## First, ${questions.length} questions`, "");
questions.forEach((question, index) => md.push(`${index + 1}. ${question}`, "", "   Your answer: ________________________________________", ""));
for (const place of places) {
  md.push(`## ${place.title}`, "");
  if (place.note) md.push(`*${place.note}*`, "");
  for (const shot of place.pictures) {
    md.push(`<img src="${shot.path}" width="${Math.min(shot.width, 320)}" alt="${escapeHtml(shot.caption)}">`, "", `<sub>${shot.caption}</sub>`, "");
  }
  md.push("| # | English | Our Kiswahili | Where you see it | OK, or your correction |", "|---|---|---|---|---|");
  for (const row of place.rows) {
    const where = `${row.where}${row.heard ? " 🔊" : ""}`;
    md.push(`| ${row.number} | ${cell(shown(row, row.en, markMd, t => t))} | ${cell(shown(row, row.sw, markMd, t => t))} | ${cell(where)} |  |`);
  }
  md.push("");
}
md.push("## For the shop's team", "");
md.push("Where each answer goes. App keys are in `src/lib/i18n/dictionaries` (shopper words in `storefront-*.ts`); *showroom-copy.ts* keys in `src/components/home/showroom-copy.ts`; *mockup* keys are not built yet (`docs/design/mobile-redesign/src/strings.js`, or the decided wording in `sw-review/redesign.mjs`). " +
  "The same phrases, with the glossary notes, are in [SW-REVIEW.md](SW-REVIEW.md#redesign-2026-12-23).", "");
md.push("| # | Key |", "|---|---|");
for (const place of places) for (const row of place.rows) md.push(`| ${row.number} | \`${row.label}\` |`);
md.push("");
fs.writeFileSync(path.join(DIR, "SW-REVIEW-SHOPPER.md"), md.join("\n"));

// ---- HTML: one self-contained page (pictures inlined), readable on a phone, printable on A4.
const imageData = shot => `data:image/jpeg;base64,${fs.readFileSync(path.join(DIR, shot.path)).toString("base64")}`;
const html = [];
html.push(`<!doctype html>
<!-- Generated by docs/content/sw-review/build-shopper-pack.mjs from the live dictionaries. Do not edit by hand. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(TITLE)}</title>
<style>
  :root { --ink: #14213d; --muted: #5b6577; --line: #d6dde8; --tint: #eef4ff; --blue: #1d5fd1; --fill: #fff4d6; }
  * { box-sizing: border-box; }
  body { margin: 0; background: #f4f6fa; color: var(--ink); font: 17px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
  main { max-width: 760px; margin: 0 auto; padding: 16px 14px 40px; }
  h1 { font-size: 1.45rem; line-height: 1.2; margin: 8px 0 6px; }
  h2 { font-size: 1.2rem; margin: 28px 0 8px; }
  .meta, .note, figcaption, .ref { color: var(--muted); }
  .meta { margin: 0 0 12px; font-size: .95rem; }
  .card { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 14px; margin: 10px 0; }
  ol.how { padding-left: 1.3em; margin: 0; } ol.how li { margin: 4px 0; }
  .fill { background: var(--fill); border-bottom: 2px dotted #b07a00; padding: 0 2px; border-radius: 3px; }
  .q p { margin: 0 0 8px; }
  .shots { display: flex; flex-wrap: wrap; gap: 12px; margin: 8px 0; }
  figure { margin: 0; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 8px; max-width: 100%; }
  figure img { display: block; max-width: 100%; height: auto; border-radius: 6px; }
  figcaption { font-size: .85rem; margin-top: 6px; max-width: 320px; }
  .phrase { display: grid; grid-template-columns: 2.2em 1fr; gap: 0 10px; }
  .num { font-weight: 800; font-size: 1.1rem; color: var(--blue); }
  .phrase dl { margin: 0; }
  .phrase dt { font-size: .78rem; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); margin-top: 6px; }
  .phrase dd { margin: 0; }
  .phrase dd.sw { font-size: 1.25rem; font-weight: 700; }
  .answer { grid-column: 2; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; margin-top: 10px; }
  .answer label.ok { display: inline-flex; gap: 8px; align-items: center; font-weight: 700; min-height: 44px; padding: 0 12px; border: 1.5px solid var(--line); border-radius: 999px; }
  .answer label.ok input { width: 22px; height: 22px; }
  textarea { width: 100%; min-height: 3.2em; font: inherit; padding: 8px 10px; border: 1.5px solid var(--line); border-radius: 10px; background: #fcfdff; }
  .answer textarea { flex: 1 1 100%; }
  .ref { grid-column: 2; font-size: .75rem; margin: 6px 0 0; }
  .heard { font-size: .9rem; color: var(--muted); }
  .actions { position: sticky; bottom: 0; margin: 16px -14px 0; padding: 10px 14px; background: #f4f6fa; border-top: 1px solid var(--line); }
  button { font: inherit; font-weight: 700; min-height: 48px; padding: 0 20px; border: 0; border-radius: 999px; background: var(--blue); color: #fff; }
  #copied { margin: 8px 0 0; color: var(--muted); }
  #all { display: none; margin-top: 8px; min-height: 10em; }
  @media print {
    @page { size: A4; margin: 14mm; }
    body { background: #fff; font-size: 11.5pt; }
    main { max-width: none; padding: 0; }
    .card, figure { border-color: #999; break-inside: avoid; }
    .actions, #all, #copied { display: none !important; }
    textarea { min-height: 2.6em; border-color: #999; resize: none; }
    .shots { break-inside: avoid; }
  }
</style>
</head>
<body>
<main>
<header>
  <h1>${escapeHtml(TITLE)}</h1>
  <p class="meta">Made on ${escapeHtml(date)} from the shop's own word lists · ${total} phrases · about ${minutes} minutes</p>
  <p>Thank you for checking the new words a shopper will read in the Jojo Usafi shop. Only phrases that are new in the redesign are here.</p>
</header>
<section class="card">
  <h2 style="margin-top:0">How to help</h2>
  <ol class="how">${HOW.map(line => `<li>${inlineHtml(line).replace("Parts in <strong>bold</strong>", 'Parts <span class="fill">marked like this</span>')}</li>`).join("")}</ol>
</section>
<h2>First, ${questions.length} questions</h2>`);
questions.forEach((question, index) => {
  html.push(`<section class="card q"><p><strong>Question ${index + 1}.</strong> ${inlineHtml(question)}</p>` +
    `<textarea data-answer="Question ${index + 1}" aria-label="Your answer to question ${index + 1}" placeholder="Your answer"></textarea></section>`);
});
for (const place of places) {
  html.push(`<h2>${escapeHtml(place.title)}</h2>`);
  if (place.note) html.push(`<p class="note">${inlineHtml(place.note)}</p>`);
  if (place.pictures.length) {
    html.push(`<div class="shots">${place.pictures.map(shot => `<figure><img src="${imageData(shot)}" width="${Math.min(shot.width, 340)}" alt="${escapeHtml(shot.caption)}"><figcaption>${escapeHtml(shot.caption)}</figcaption></figure>`).join("")}</div>`);
  }
  for (const row of place.rows) {
    const where = `${inlineHtml(row.where)}${row.heard ? ' <span class="heard">🔊 read aloud, not shown</span>' : ""}`;
    html.push(`<article class="card phrase" id="p${row.number}">
  <div class="num">${row.number}</div>
  <dl>
    <dt>English</dt><dd lang="en">${shown(row, row.en, markHtml, escapeHtml)}</dd>
    <dt>Our Kiswahili</dt><dd class="sw" lang="sw">${shown(row, row.sw, markHtml, escapeHtml)}</dd>
    <dt>Where you see it</dt><dd>${where}</dd>
  </dl>
  <div class="answer">
    <label class="ok"><input type="checkbox" data-ok="${row.number}"> OK</label>
    <textarea data-answer="${row.number}" aria-label="Your correction for phrase ${row.number}" placeholder="Your correction, if needed"></textarea>
  </div>
  <p class="ref">For the shop's team: ${escapeHtml(row.label)}</p>
</article>`);
  }
}
html.push(`<div class="actions">
  <button type="button" id="copy">Copy my answers</button>
  <p id="copied" role="status"></p>
  <textarea id="all" readonly aria-label="All your answers"></textarea>
</div>
<p class="note">Thank you! Please send the answers back to the shop, as a photo of the printed pages or as the copied text.</p>
</main>
<script>
(() => {
  const KEY = "jojo-sw-review-shopper-v1";
  const fields = [...document.querySelectorAll("[data-answer], [data-ok]")];
  const id = el => el.dataset.answer ? "a:" + el.dataset.answer : "ok:" + el.dataset.ok;
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}
  for (const el of fields) {
    if (!(id(el) in saved)) continue;
    if (el.type === "checkbox") el.checked = !!saved[id(el)]; else el.value = saved[id(el)];
  }
  const save = event => {
    if (!fields.includes(event.target)) return;
    const el = event.target;
    saved[id(el)] = el.type === "checkbox" ? el.checked : el.value;
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {}
  };
  document.addEventListener("input", save);
  document.addEventListener("change", save);
  document.getElementById("copy").addEventListener("click", async () => {
    const lines = [];
    for (const el of document.querySelectorAll("[data-answer]")) {
      const n = el.dataset.answer;
      const ok = document.querySelector('[data-ok="' + n + '"]');
      const text = el.value.trim();
      if (text) lines.push((/^\\d+$/.test(n) ? "#" + n : n) + ": " + text);
      else if (ok && ok.checked) lines.push("#" + n + ": OK");
    }
    const all = lines.length ? "Kiswahili check, Jojo Usafi\\n" + lines.join("\\n") : "";
    const status = document.getElementById("copied");
    const box = document.getElementById("all");
    if (!all) { status.textContent = "Nothing to copy yet."; return; }
    try { await navigator.clipboard.writeText(all); status.textContent = "Copied " + lines.length + " answers. Paste them into a message."; }
    catch { box.style.display = "block"; box.value = all; box.select(); status.textContent = "Select the text below and copy it."; }
  });
})();
</script>
</body>
</html>
`);
fs.writeFileSync(path.join(DIR, "SW-REVIEW-SHOPPER.html"), html.join("\n"));

const pictures = places.reduce((sum, place) => sum + place.pictures.length, 0);
console.log(`SW-REVIEW-SHOPPER: ${total} phrases in ${places.length} groups, ${questions.length} questions, ${pictures} pictures.`);
if (stale.length) console.warn(`Pictures left out until capture-shopper-shots.mjs is run again: ${stale.join("; ")}`);
