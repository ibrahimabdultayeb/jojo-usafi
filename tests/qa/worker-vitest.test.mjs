import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { DEV_PROJECT_REF } from "../../scripts/lib/target-verify.mjs";
test("real Vitest workers refuse support clients outside setup and accept the provided leased capability", () => {
  const root = process.cwd();
  const dir = mkdtempSync(join(root, "tests", "qa", ".worker-proof-"));
  const url = relative => pathToFileURL(resolve(root, relative)).href;
  const env = { APP_ENV: "staging", BASE_URL: "http://localhost:3003", QA_APP_ORIGIN: "http://localhost:3003", NEXT_PUBLIC_SUPABASE_URL: "https://" + DEV_PROJECT_REF + ".supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "isolated-not-a-credential" };
  const spec = join(dir, "proof.test.ts");
  const setup = join(dir, "setup.mjs");
  const config = join(dir, "config.mjs");
  try {
    writeFileSync(spec, `import { test, expect } from "vitest";
import { anonClient, serviceClient } from ${JSON.stringify(url("tests/db/support.ts"))};
test("outside session", () => {
  expect(() => anonClient()).toThrow("BLOCKED: session.missing");
  expect(() => serviceClient()).toThrow("BLOCKED: session.missing");
});`);
    writeFileSync(config, `export default { test: { include: [${JSON.stringify(spec.replaceAll("\\", "/"))}], env: ${JSON.stringify(env)}, reporters: ["dot"] } };`);
    const run = () => spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "--config", config], { cwd: root, encoding: "utf8", timeout: 30000 });
    let result = run();
    assert.equal(result.status, 0, result.stdout + result.stderr);
    writeFileSync(setup, `import { runMutationSession } from ${JSON.stringify(url("scripts/lib/gate-session.mjs"))};
import { serveWorkerSession } from ${JSON.stringify(url("scripts/lib/worker-session.mjs"))};
export default async function(project) {
  let ready, fail, finish;
  const started = new Promise((r,j) => { ready=r; fail=j; });
  const done = new Promise(r => { finish=r; });
  const running = runMutationSession("isolated", async session => {
    const broker = await serveWorkerSession(session);
    try { project.provide("qaSession", broker.descriptor); ready(); await done; }
    finally { await broker.close(); }
  }, { verify: async () => ({ projectRef: ${JSON.stringify(DEV_PROJECT_REF)}, appOrigin: "http://localhost:3003" }),
       readiness: () => {}, journalFactory: () => ({ record() {}, assertComplete() {} }), lifecycle: { policies: async () => {}, bind: async () => {}, end: async () => {} }, acquire: async () => ({ assertOwned: async () => {}, release: async () => {} }) });
  void running.catch(fail);
  await started;
  return async () => { finish(); await running; };
}`);
    writeFileSync(spec, `import { test, expect, inject } from "vitest";
import { anonClient } from ${JSON.stringify(url("tests/db/support.ts"))};
test("inside session", async () => {
  const d = inject("qaSession");
  const response = await fetch(d.url, { method: "POST", headers: { authorization: "Bearer " + d.token } });
  expect(response.status).toBe(204);
  expect(anonClient()).toBeTruthy(); // construction only; NO Supabase request
});`);
    writeFileSync(config, `export default { test: { include: [${JSON.stringify(spec.replaceAll("\\", "/"))}], globalSetup: [${JSON.stringify(setup.replaceAll("\\", "/"))}], env: ${JSON.stringify(env)}, reporters: ["dot"] } };`);
    result = run();
    assert.equal(result.status, 0, result.stdout + result.stderr);
  } finally {
    assert.ok(resolve(dir).startsWith(resolve(root, "tests", "qa") + (process.platform === "win32" ? "\\" : "/")));
    rmSync(dir, { recursive: true, force: true });
  }
});
