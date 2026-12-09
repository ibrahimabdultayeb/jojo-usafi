import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { DEV_PROJECT_REF, verifyTarget, verifyConfiguredTarget, verifyFixtureAccount } from "../../scripts/lib/target-verify.mjs";
import { acquireMutationLease, withMutationLease } from "../../scripts/lib/mutation-lease.mjs";
import { RequiredScenarios } from "../../scripts/lib/required-scenarios.mjs";
import { BLOCKED_GATES, assertGateReady } from "../../scripts/lib/gate-policy.mjs";

const appOrigin = "http://localhost:3003";
const valid = () => ({
  apiUrl: `https://${DEV_PROJECT_REF}.supabase.co`, appUrl: appOrigin,
  expectedAppOrigin: appOrigin, cliRef: DEV_PROJECT_REF, appEnv: "staging",
  attestation: { projectRef: DEV_PROJECT_REF, appOrigin, appEnv: "staging" },
});
const temporary = () => mkdtempSync(join(tmpdir(), "jojo-qa-isolated-"));
test("wrong API, application, CLI, environment or server binding prevents the first write", () => {
  const cases = [
    { apiUrl: "https://wrong.supabase.co" },
    { apiUrl: `https://${DEV_PROJECT_REF}.supabase.co.evil.test` },
    { apiUrl: `https://evil.test/?ref=${DEV_PROJECT_REF}` },
    { apiUrl: `https://secret@${DEV_PROJECT_REF}.supabase.co` },
    { appUrl: "http://localhost:3000" },
    { appUrl: appOrigin + "/not-an-origin" },
    { cliRef: "wrong" }, { appEnv: "production" },
    { attestation: undefined },
    { attestation: { ...valid().attestation, projectRef: "wrong" } },
    { attestation: { ...valid().attestation, appOrigin: "https://wrong.test" } },
  ];
  for (const change of cases) {
    let writes = 0;
    assert.throws(() => { verifyTarget({ ...valid(), ...change }); writes++; }, /^Error: BLOCKED: target\./);
    assert.equal(writes, 0);
  }
  assert.deepEqual(verifyTarget(valid()), { projectRef: DEV_PROJECT_REF, appOrigin });
});
test("target errors never echo supplied values", () => {
  assert.throws(() => verifyTarget({ ...valid(), apiUrl: "secret-input-value" }), error => {
    assert.ok(!error.message.includes("secret-input-value"));
    return true;
  });
});
test("configured target reads the actual CLI link and rejects it before a network request", async () => {
  const cwd = temporary();
  try {
    mkdirSync(join(cwd, "supabase", ".temp"), { recursive: true });
    writeFileSync(join(cwd, "supabase", ".temp", "project-ref"), "wrong");
    let requests = 0;
    await assert.rejects(verifyConfiguredTarget({
      cwd, requireCli: true, env: { NEXT_PUBLIC_SUPABASE_URL: valid().apiUrl, BASE_URL: appOrigin, QA_APP_ORIGIN: appOrigin, APP_ENV: "staging" },
      request: async () => { requests++; throw new Error("must not request"); },
    }), /target.cli/);
    assert.equal(requests, 0);
  } finally { rmSync(cwd, { recursive: true }); }
});
test("configured target checks a fake server attestation with redirects disabled", async () => {
  const cwd = temporary();
  try {
    mkdirSync(join(cwd, "supabase", ".temp"), { recursive: true });
    writeFileSync(join(cwd, "supabase", ".temp", "project-ref"), DEV_PROJECT_REF);
    const options = {
      cwd, env: { NEXT_PUBLIC_SUPABASE_URL: valid().apiUrl, BASE_URL: appOrigin, QA_APP_ORIGIN: appOrigin, APP_ENV: "staging" },
      request: async (url, init) => {
        assert.equal(init.redirect, "error");
        return { ok: true, url, json: async () => valid().attestation };
      },
    };
    assert.deepEqual(await verifyConfiguredTarget(options), verifyTarget(valid()));
    await assert.rejects(verifyConfiguredTarget({ ...options, request: async () => ({
      ok: true, url: "https://redirect.test/api/qa/target", json: async () => valid().attestation,
    }) }), /target.server-binding/);
  } finally { rmSync(cwd, { recursive: true }); }
});

function account() {
  const entry = { authUserId: "auth-fixture", adminProfileId: "profile-fixture", email: "qa-manager@jojo-usafi.test", role: "manager" };
  return {
    target: verifyTarget(valid()), manifest: { projectRef: DEV_PROJECT_REF }, entry, designation: { ...entry },
    user: { id: entry.authUserId, email: entry.email, app_metadata: { qa_project_ref: DEV_PROJECT_REF, qa_fixture: true } },
    profile: { id: entry.adminProfileId, auth_user_id: entry.authUserId, email: entry.email, role: "manager", active: true },
  };
}
test("independent account designation, Auth metadata and profile must all match before reset", () => {
  assert.equal(verifyFixtureAccount(account()).role, "manager");
  for (const mutate of [
    a => { a.entry.authUserId = "real-user"; },
    a => { a.profile.role = "owner"; },
    a => { a.profile.active = false; },
    a => { a.user.email = "someone@example.test"; },
    a => { a.user.app_metadata = {}; },
    a => { a.manifest.projectRef = "wrong"; },
    a => { a.designation = null; },
  ]) {
    const input = account();
    mutate(input);
    let writes = 0;
    assert.throws(() => { verifyFixtureAccount(input); writes++; }, /BLOCKED: account/);
    assert.equal(writes, 0);
  }
});
test("one lease blocks a second runner in a separate process, regardless of worktree", () => {
  const root = temporary();
  try {
    const target = verifyTarget(valid());
    const lease = acquireMutationLease(target, { root });
    const leaseModule = new URL("../../scripts/lib/mutation-lease.mjs", import.meta.url).href;
    const code = `import { acquireMutationLease } from ${JSON.stringify(leaseModule)};
      try { acquireMutationLease(${JSON.stringify(target)}, {root:${JSON.stringify(root)}}); process.exitCode=1; }
      catch(e) { if(!e.message.includes("lease.busy")) process.exitCode=2; }`;
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", cwd: root });
    assert.equal(child.status, 0, child.stderr);
    lease.release();
    acquireMutationLease(target, { root }).release();
  } finally { rmSync(root, { recursive: true }); }
});
test("stale leases are reported and never stolen; owner mismatch prevents deletion", () => {
  const root = temporary();
  try {
    const target = verifyTarget(valid());
    const lease = acquireMutationLease(target, { root });
    utimesSync(lease.file, new Date(0), new Date(0));
    assert.throws(() => acquireMutationLease(target, { root }), /lease.stale/);
    const record = JSON.parse(readFileSync(lease.file, "utf8"));
    writeFileSync(lease.file, JSON.stringify({ ...record, owner: "someone-else" }));
    assert.throws(() => lease.release(), /lease.lost/);
    assert.equal(JSON.parse(readFileSync(lease.file, "utf8")).owner, "someone-else");
  } finally { rmSync(root, { recursive: true }); }
});
test("lease releases after a failed isolated runner", async () => {
  const root = temporary();
  try {
    const target = verifyTarget(valid());
    await assert.rejects(withMutationLease(target, async () => { throw new Error("fixture failure"); }, { root }), /fixture failure/);
    acquireMutationLease(target, { root }).release();
  } finally { rmSync(root, { recursive: true }); }
});
test("missing credentials, skipped required dialogs and uncaptured states never PASS", async () => {
  const report = new RequiredScenarios(["manager", "order-staff", "dialog", "state"]);
  report.record("manager", "PASS");
  report.record("dialog", "SKIPPED", "opener missing");
  assert.equal(report.summary().status, "BLOCKED");
  assert.equal(report.summary().executed, 1);
  await assert.rejects(report.capture(async () => { throw new Error("screenshot failed"); }));
  assert.equal(report.summary().captures, 0);
  await report.capture(async () => {});
  assert.equal(report.summary().captures, 1);
  report.record("dialog", "FAIL");
  report.record("dialog", "PASS");
  assert.equal(report.summary().status, "FAIL");
});
test("all required scenarios must complete; actual captures remain independent", async () => {
  const report = new RequiredScenarios(["one", "two"]);
  report.record("one", "PASS");
  report.record("two", "PASS");
  await report.capture(async () => {});
  assert.deepEqual({ ...report.summary(), scenarios: undefined }, {
    status: "PASS", required: 2, executed: 2, passed: 2, failed: 0, blocked: 0,
    skipped: 0, captures: 1, problems: 0, scenarios: undefined,
  });
  assert.equal(report.summary(1).status, "FAIL");
});
test("all named npm shared-data entry points remain quarantined without importing their runners", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
  for (const gate of Object.keys(BLOCKED_GATES).filter(gate => !["catalogue:import", "owner:claim", "qa:leaf-smoke"].includes(gate))) {
    assert.equal(pkg.scripts[gate], "node scripts/lib/shared-data-gate.mjs " + gate);
    assert.throws(() => assertGateReady(gate), /BLOCKED:/);
  }
});
test("leaf smoke is a direct quarantined entry, not an npm registration", () => {
  const source = readFileSync(new URL("../../scripts/qa-leaf-smoke.mjs", import.meta.url), "utf8");
  assert.match(source, /await runGate\("qa:leaf-smoke"\)/);
  assert.throws(() => assertGateReady("qa:leaf-smoke"), /BLOCKED/);
});
test("width and required-dialog instrumentation exists without launching a browser", () => {
  const source = readFileSync(new URL("../../scripts/qa-screenshots.mjs", import.meta.url), "utf8");
  for (const width of [390, 430, 768, 1024, 1440, 1920, 3440]) assert.ok(source.includes("width: " + width));
  assert.ok(source.includes("REQUIRED DIALOG MISSING"));
  assert.ok(source.includes("REQUIRED DIALOG DID NOT OPEN"));
  assert.ok(source.includes("coverage.summary(problems.length)"));
});
