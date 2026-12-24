// Touch targets: every filled button the inventory found, before and after, matched by screen,
// browser, size, language and label. Prints any change of width or height (in CSS pixels).
//   node docs/qa/LAPTOP-STYLE/tools/targets.mjs <before-dir> <after-dir> [<before-dir> <after-dir> ...]
import { readFileSync } from "node:fs";
const args = process.argv.slice(2);
let compared = 0, changed = 0;
for (let i = 0; i < args.length; i += 2) {
  const load = d => JSON.parse(readFileSync(`${d}/inventory.json`, "utf8")).results.filter(r => r.buttons);
  const before = load(args[i]), after = load(args[i + 1]);
  for (const b of before) {
    const a = after.find(x => x.screen === b.screen && x.browser === b.browser && x.size === b.size && x.lang === b.lang);
    if (!a) continue;
    const used = new Set();
    for (const btn of b.buttons) {
      const j = a.buttons.findIndex((x, k) => !used.has(k) && x.label === btn.label);
      if (j < 0) continue;
      used.add(j); compared++;
      const m = a.buttons[j];
      if (m.w !== btn.w || m.h !== btn.h) {
        changed++;
        console.log(`${b.screen} ${b.browser} ${b.size} ${b.lang}: "${btn.label}" ${btn.w}x${btn.h} -> ${m.w}x${m.h}`);
      }
    }
  }
}
console.log(`${compared} buttons compared, ${changed} changed size`);
