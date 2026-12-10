import test from "node:test";
import assert from "node:assert/strict";
import { assertLoopback, sanitizedEnvironment, localFetch } from "../../scripts/lib/local-db-environment.mjs";
test("local URL guard rejects hosted, deceptive suffixes and non-HTTP URLs", () => {
  for (const url of ["https://dyjhacbbedytcstxxjzl.supabase.co", "http://localhost.evil.test", "file:///tmp/a", undefined]) {
    assert.throws(() => assertLoopback(url), /BLOCKED/);
  }
  assert.equal(assertLoopback("http://127.0.0.1:54321").hostname, "127.0.0.1");
  assert.equal(assertLoopback("http://localhost:54321").hostname, "localhost");
});
test("sanitizer removes inherited shared credentials and external Sheet configuration", () => {
  const env = sanitizedEnvironment({ SUPABASE_ACCESS_TOKEN: "shared", SUPABASE_SERVICE_ROLE_KEY: "shared",
    NEXT_PUBLIC_SUPABASE_URL: "https://shared.invalid", DATABASE_URL: "postgres://shared",
    GOOGLE_SERVICE_ACCOUNT: "shared", INSPECT_REAL_SHEET: "1" });
  assert.equal(env.SUPABASE_ACCESS_TOKEN, "");
  assert.equal(env.SUPABASE_SERVICE_ROLE_KEY, "");
  assert.equal(env.DATABASE_URL, undefined);
  assert.equal(env.GOOGLE_SERVICE_ACCOUNT, undefined);
  assert.equal(env.INSPECT_REAL_SHEET, "0");
  assertLoopback(env.NEXT_PUBLIC_SUPABASE_URL);
});
test("local request guard rejects external destinations and redirects", async () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, sanitizedEnvironment());
    let called = false;
    const request = localFetch(async (_input, init) => { called = true; assert.equal(init.redirect, "error"); return new Response("ok"); });
    await assert.rejects(request("https://dyjhacbbedytcstxxjzl.supabase.co/rest/v1/products"), /BLOCKED/);
    await assert.rejects(request("http://localhost:9999"), /BLOCKED/);
    assert.equal(called, false);
    await request("http://127.0.0.1:54321/rest/v1/products");
    assert.equal(called, true);
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
  }
});
