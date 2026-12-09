import { pathToFileURL } from "node:url";
import { verifyConfiguredTarget, DEV_PROJECT_REF } from "./target-verify.mjs";
import { serviceClientFor } from "./service-client.mjs";
import { LEASE_BUCKET } from "./project-lease.mjs";
import { inspectLeasePolicies } from "./backend-lease.mjs";
const blocked = code => { throw new Error("BLOCKED: bucket." + code); };
/**
 * inspectPolicies must be a reviewed server catalogue reader, not a public flag
 * or an anonymous HTTP probe. BE-09 is UNAPPLIED; missing RPC refuses.
 */
export async function provisionLeaseBucket({
  verify = verifyConfiguredTarget, env = process.env, clientFactory = serviceClientFor,
  inspectPolicies = inspectLeasePolicies,
} = {}) {
  const target = await verify();
  if (target?.projectRef !== DEV_PROJECT_REF) blocked("target");
  const client = clientFactory(target, env);
  const checkPolicies = async () => {
    const proof = await inspectPolicies(client, LEASE_BUCKET);
    if (proof?.projectRef !== target.projectRef || proof.bucket !== LEASE_BUCKET ||
        proof.status !== "proven" || proof.publicPolicies !== 0 || proof.browserWritePolicies !== 0) blocked("policies");
  };
  // Fail before provisioning if policies cannot be inspected.
  await checkPolicies();
  let result = await client.storage.getBucket(LEASE_BUCKET);
  if (result.error) {
    if (String(result.error.statusCode ?? result.error.status) !== "404") blocked("read");
    const created = await client.storage.createBucket(LEASE_BUCKET, { public: false });
    if (created.error) blocked("create-ambiguous");
    result = await client.storage.getBucket(LEASE_BUCKET);
  }
  if (result.error || result.data?.id !== LEASE_BUCKET || result.data.public !== false) blocked("not-private");
  await checkPolicies();
  return { private: true, policiesVerified: true };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { await provisionLeaseBucket(); console.log("PASS: private lease bucket verified"); }
  catch (e) { console.error(e.message?.startsWith("BLOCKED:") ? e.message : "BLOCKED: bucket.failed"); process.exitCode = 2; }
}
