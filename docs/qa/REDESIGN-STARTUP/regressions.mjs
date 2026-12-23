import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

// Replay the signed-out owner tests without writing into their evidence.
const suites = { motion: "OWNER-DEC23-MOTION", back: "MOBILE-FIX-BACK", scroll: "SCROLL-LOCK" };
const [mode, singleCase] = process.argv.slice(2);
assert.ok(Object.hasOwn(suites, mode));
assert.equal(process.env.NEXT_PUBLIC_SUPABASE_URL, "http://127.0.0.1:54321");
if (singleCase) assert.ok(mode === "motion" && /^(chromium|webkit)-(en|sw)-(320|390|768|1440)$/.test(singleCase));

const original = fs.readFileSync("docs/qa/" + suites[mode] + "/check.mjs", "utf8");
process.env.JOJO_QA_PORT = "3402";
assert.ok(original.includes(mode === "motion" ? "http://127.0.0.1:3405" : "process.env.JOJO_QA_PORT"));
let code = original.replace("http://127.0.0.1:3405", "http://127.0.0.1:3402")
  .replace('new URL("../REDESIGN-NAV/compact-" + name', 'new URL("../../tmp/combined-" + name');
if (singleCase) {
  const anchor = 'const name = [engine.name(), locale, width].join("-");';
  assert.ok(code.includes(anchor));
  code = code.replace(anchor, anchor + '\n        if (name !== ' + JSON.stringify(singleCase) + ') continue;')
    .replace('evidence("frames.csv")', 'evidence("frames-' + singleCase + '.csv")');
}

fs.mkdirSync("tmp", { recursive: true });
const dir = fs.mkdtempSync(path.join("tmp", "startup-regression-"));
const file = path.join(dir, "check.mjs");
try {
  fs.writeFileSync(file, code);
  const result = spawnSync(process.execPath, [file, ...(mode === "motion" ? ["matrix"] : [])], { stdio:"inherit", windowsHide:true });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  if (fs.existsSync(file)) fs.unlinkSync(file);
  fs.rmdirSync(dir);
}
