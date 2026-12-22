// Compact view of a scenario result file: audits reduced to their findings, logs to errors only.
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const noise = /cart-count-feedback|© 20|Delivering across selected|Tunafikisha|"Home"|"Shop"|"Search"|"Help"|"Cart \d|"Cart"|min-w-5|Mwanzo|Duka|Tafuta|Msaada|Kikapu \d/;
const slim = v => {
  if (v && typeof v === "object" && "vw" in v && "smallTargets" in v) {
    const pick = {};
    for (const k of ["overflowX", "smallTargets", "smallText", "lowContrast", "truncated", "covered", "pastEdge", "shifts", "docHeight"]) {
      const val = v[k];
      if (Array.isArray(val)) { const f = [...new Set(val.map(x => typeof x === "string" ? x : JSON.stringify(x)))].filter(l => !noise.test(l)); if (f.length) pick[k] = f.slice(0, 10); }
      else if (val) pick[k] = val;
    }
    return pick;
  }
  return v;
};
for (const [rep, out] of Object.entries(data)) {
  console.log(`=== ${rep}`);
  for (const [k, v] of Object.entries(out)) {
    if (k === "log") { console.log("log:", JSON.stringify({ console: v?.console?.filter(c => !/preload/.test(c)), pageErrors: v?.pageErrors })); continue; }
    console.log(k + ":", JSON.stringify(slim(v), null, 0).slice(0, 1800));
  }
}
