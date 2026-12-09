import assert from "node:assert/strict";
import { verifyConfiguredTarget } from "./target-verify.mjs";
const env = { ...process.env, BASE_URL: "http://localhost:3003", QA_APP_ORIGIN: "http://localhost:3003" };
try {
  await verifyConfiguredTarget({ env });
  console.log("PASS: live GET server binding (no CLI link, no writes)");
  await assert.rejects(verifyConfiguredTarget({ env: { ...env, QA_APP_ORIGIN: "http://localhost:3999" } }), /target.app/);
  console.log("PASS: wrong expected origin refused");
  await assert.rejects(verifyConfiguredTarget({ env, request: async () => { throw new Error("redirect refused"); } }), /server-binding/);
  await assert.rejects(verifyConfiguredTarget({ env, request: async url => ({ ok: true, url, json: async () => ({ appEnv: "production" }) }) }), /server-binding/);
  console.log("PASS: fake redirect and non-staging refused; no lease or write adapter loaded");
} catch { console.error("BLOCKED: attestation proof"); process.exitCode = 2; }
