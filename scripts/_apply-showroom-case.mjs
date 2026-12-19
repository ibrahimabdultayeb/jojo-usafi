import fs from 'node:fs';
const fix = (v) => v.replace(/(^|[\s/(-])(\p{Ll})/gu, (_, b, l) => b + l.toUpperCase()).replace(/Dar Es Salaam/g, 'Dar es Salaam');
const scalar = new Set(['shopAll', 'browseCategories', 'onStand', 'viewProduct', 'brandFamily', 'browseAll', 'featured', 'featuredTitle', 'previous', 'more', 'inAction', 'surfexTitle', 'viewSurfex', 'surfaceCare', 'whyTitle_', 'orderingTitle', 'stepLabel', 'trackOrder', 'information', 'deliveryAreas', 'reduceMotion', 'closeLabel']);
const allElems = new Set(['needsTitle', 'whyTitle', 'closeTitle']);
const firstElem = new Set(['categories', 'steps', 'benefits']);
const changes = [];
const file = 'src/components/home/showroom-copy.ts';
const lines = fs.readFileSync(file, 'utf8').split('\n');
let locale = 'en';
let key = '';
for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('const sw')) locale = 'sw';
  const k = lines[i].match(/^  (\w+): /);
  if (k) key = k[1];
  const sm = lines[i].match(/^  (\w+): "(.*)",$/);
  if (sm && scalar.has(sm[1])) {
    const n = fix(sm[2]);
    if (n !== sm[2]) { changes.push(`${locale}\tshowroom.${sm[1]}\t${sm[2]}\t${n}`); lines[i] = lines[i].replace(`"${sm[2]}"`, `"${n}"`); }
    continue;
  }
  if (allElems.has(key) && /^  \w+: \[/.test(lines[i])) {
    lines[i] = lines[i].replace(/"([^"]*)"/g, (all, s) => { const n = fix(s); if (n !== s) changes.push(`${locale}\tshowroom.${key}\t${s}\t${n}`); return `"${n}"`; });
    continue;
  }
  if (firstElem.has(key) && /^    \["/.test(lines[i])) {
    lines[i] = lines[i].replace(/^(    \[")([^"]*)"/, (all, pre, s) => { const n = fix(s); if (n !== s) changes.push(`${locale}\tshowroom.${key}[0]\t${s}\t${n}`); return `${pre}${n}"`; });
  }
}
fs.writeFileSync(file, lines.join('\n'));
fs.appendFileSync('docs/qa/SF-LABELS/changes-dictionaries.tsv', changes.join('\n') + '\n');
console.log(changes.length);
