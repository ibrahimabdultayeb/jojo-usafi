// Local production server on 3402. Eight contexts, 104 idle taps per link.
import { webkit } from "playwright";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { countRecovery, kinds, open, prepare, retries } from "./links.mjs";

mkdirSync("tmp/net", { recursive: true });
const file = "tmp/net/idle-" + Date.now() + ".jsonl";
writeFileSync(file, "", { flag: "wx" });
console.log(file);
const browser = await webkit.launch();
const rows = [];
async function run(lane) {
  const locale = lane % 2 ? "sw" : "en";
  const width = lane % 4 < 2 ? 390 : 820;
  const { page, documents } = await open(browser, locale, width, countRecovery);
  page.setDefaultTimeout(30000);
  try {
    for (let i = 0; i < 52; i++) {
      const kind = kinds[(i + lane) % 4], idle = [3000, 4500, 6000][(i + lane) % 3];
      const r = { lane, i, kind, width, locale, idle };
      try {
        const { a, to } = await prepare(page, kind, locale, idle);
        const before = documents(), fired = await retries(page);
        const begin = Date.now();
        await a.tap({ timeout: 20000 });
        r.tapped = true;
        const limit = Date.now() + 20000;
        while (new URL(page.url()).pathname !== to.pathname && Date.now() < limit) await page.waitForTimeout(200);
        r.ms = Date.now() - begin;
        await page.waitForTimeout(750);
        r.recoveries = await retries(page) - fired;
        r.documents = documents() - before;
        const url = new URL(page.url());
        r.ok = url.pathname === to.pathname && url.searchParams.get("category") === to.searchParams.get("category") &&
          r.recoveries <= 1 && r.documents <= 1;
      } catch (e) {
        r.error = e.message.split("\n")[0].slice(0, 160);
      }
      rows.push(r);
      appendFileSync(file, JSON.stringify(r) + "\n");
      if (!r.ok || r.recoveries) console.log(r);
      if (rows.length % 40 === 0) console.log(rows.length, new Date().toISOString());
    }
  } finally { await page.context().close(); }
}
try {
  await Promise.all(Array.from({ length: 8 }, (_, i) => run(i)));
} finally { await browser.close(); }
for (const kind of kinds) {
  const trials = rows.filter(r => r.kind === kind);
  console.log(kind, trials.filter(r => r.ok).length, "passed,", trials.filter(r => r.tapped).length,
    "taps,", trials.reduce((n, r) => n + (r.recoveries ?? 0), 0), "recoveries");
  if (trials.length !== 104 || !trials.every(r => r.ok)) process.exitCode = 1;
}
