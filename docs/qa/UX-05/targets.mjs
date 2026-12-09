// Small tap targets with footer links and product-card title links (whole card is the target) removed.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const r = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "raw.json"), "utf8"));
const footer = /"(Track Your Order|Contact Us|Delivery areas|How ordering works|All Products|Laundry care|Kitchen|Washroom|Housekeeping|Personal care|Vehicle care|Bidhaa Zote|Kufulia|Jikoni|Bafuni|Usafi wa nyumba|Kujitunza|Usafi wa magari|Fuatilia Agizo Lako|Wasiliana Nasi|Maeneo ya usafirishaji|Jinsi ya kuagiza)"/;
const m = new Map();
for (const c of r.cases) for (const t of c.smallTargets ?? []) {
  if (footer.test(t)) continue;
  const isCardTitle = /^a "/.test(t) && /\d+x(17|37)$/.test(t); // h3 title link inside a fully clickable card
  const k = `${isCardTitle ? "[card title link]" : c.page} | ${isCardTitle ? "" : t}`;
  const d = m.get(k) ?? { n: 0, at: new Set() }; d.n++; d.at.add(`${c.loc}-${c.w}`); m.set(k, d);
}
for (const [k, v] of [...m].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(v.n, k, [...v.at].slice(0, 4).join(","));
const f = r.cases.filter((c) => c.focus);
console.log("focus cases", f.length, "without ring:", f.filter((c) => c.focus.some((x) => !x.ring && x.onscreen)).length);
console.log("fatal", r.cases.filter((c) => c.fatal).length, "errors", r.cases.filter((c) => c.errors?.length).length, "overflow", r.cases.filter((c) => c.docOverflowX).length, "pokesOut", r.cases.filter((c) => c.pokesOut?.length).length, "clipped", r.cases.filter((c) => c.clipped?.length).length, "distorted", r.cases.filter((c) => c.distorted?.length).length);
console.log("notfound/gate/admin:", r.cases.filter((c) => ["notfound", "language-gate", "admin-signin"].includes(c.page)).map((c) => `${c.page}@${c.w}:${c.h1Count ?? ""}`).join(" "));
