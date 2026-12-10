// Round 2 vs round 1 automated comparison (../UX-07/raw-r2.json = UX-05 run, ../UX-05/raw.json = this run).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const H = dirname(fileURLToPath(import.meta.url));
const a = JSON.parse(readFileSync(join(H, "raw-r2.json"), "utf8")).cases, b = JSON.parse(readFileSync(join(H, "..", "UX-05", "raw.json"), "utf8")).cases;
const tot = (cs, f) => cs.filter(f).length;
const flags = { fatal: (c) => c.fatal, errors: (c) => c.errors?.length, overflow: (c) => c.docOverflowX, pokesOut: (c) => c.pokesOut?.length, clipped: (c) => c.clipped?.length, distorted: (c) => c.distorted?.length, noFocusRing: (c) => c.focus?.some((f) => !f.ring && f.onscreen) };
for (const [k, f] of Object.entries(flags)) console.log(k.padEnd(12), "r1", tot(a, f), "r2", tot(b, f));
const footerRe = /"(Track Your Order|Contact Us|Delivery areas|How ordering works|All Products|Laundry care|Kitchen|Washroom|Housekeeping|Personal care|Vehicle care|Bidhaa Zote|Kufulia|Jikoni|Bafuni|Usafi wa nyumba|Kujitunza|Usafi wa magari|Fuatilia Agizo Lako|Wasiliana Nasi|Maeneo ya usafirishaji|Jinsi ya kuagiza)"/;
const small = (cs, f) => cs.reduce((n, c) => n + (c.smallTargets ?? []).filter(f).length, 0);
console.log("small targets: footer links r1", small(a, (t) => footerRe.test(t)), "r2", small(b, (t) => footerRe.test(t)));
console.log("small targets: card title links r1", small(a, (t) => /\d+x(17|37)$/.test(t) && !footerRe.test(t)), "r2", small(b, (t) => /\d+x(17|37)$/.test(t) && !footerRe.test(t)));
console.log("small targets: hero hotspots r1", small(a, (t) => /View product|Tazama bidhaa/.test(t)), "r2", small(b, (t) => /View product|Tazama bidhaa/.test(t)));
console.log("other small targets r2:", [...new Set(b.flatMap((c) => (c.smallTargets ?? []).filter((t) => !footerRe.test(t) && !/\d+x(17|37)$/.test(t) && !/View product|Tazama bidhaa/.test(t)).map((t) => `${c.page}:${t}`)))].slice(0, 8).join(" | "));
const h = (cs, w, l) => cs.find((c) => c.page === "home" && c.w === w && c.loc === l)?.type;
for (const w of [390, 1440]) console.log("home type", w, "r1", JSON.stringify(h(a, w, "en")?.h2), "r2", JSON.stringify(h(b, w, "en")?.h2));
const nf = b.filter((c) => c.page === "notfound").map((c) => `${c.w}:h1=${c.h1Count} fixed=${c.fixedHeightPct}%`);
console.log("404 r2:", nf.slice(0, 4).join(" "));
// new textOverImage / pokesOut / clipped items in r2 absent in r1 (excluding drawer behind-page artefacts)
const key = (c, k, v) => `${c.page}|${c.loc}|${c.w}|${k}|${v}`;
const seen = new Set(a.flatMap((c) => ["pokesOut", "clipped", "distorted", "textOverImage"].flatMap((k) => (c[k] ?? []).map((v) => key(c, k, v)))));
const fresh = b.filter((c) => c.page !== "cart-drawer").flatMap((c) => ["pokesOut", "clipped", "distorted", "textOverImage"].flatMap((k) => (c[k] ?? []).map((v) => key(c, k, v)))).filter((x) => !seen.has(x));
console.log("new layout flags r2:", fresh.length, fresh.slice(0, 6).join(" ; "));
