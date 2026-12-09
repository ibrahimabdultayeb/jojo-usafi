import { DEV_PROJECT_REF } from "./target-verify.mjs";
import { LEASE_BUCKET } from "./project-lease.mjs";
const fail = code => { throw new Error("BLOCKED: " + code); };
export async function inspectLeasePolicies(client) {
  let result;
  try { result = await client.rpc("qa_inspect_lease_policies"); } catch { fail("bucket.policy-inspector-unavailable"); }
  const data = result?.data;
  if (result?.error || data?.projectRef !== DEV_PROJECT_REF || data.bucket !== LEASE_BUCKET ||
      data.status !== "proven" || data.publicPolicies !== 0 || data.browserWritePolicies !== 0) fail("bucket.policies");
  return data;
}
export function backendLeaseLifecycle(client) {
  return {
    async policies() {
      await inspectLeasePolicies(client);
      const bucket = await client.storage.getBucket(LEASE_BUCKET);
      if (bucket.error || bucket.data?.id !== LEASE_BUCKET || bucket.data.public !== false) fail("bucket.not-private");
      await inspectLeasePolicies(client);
    },
    async bind(binding) {
      let result;
      try { result = await client.rpc("qa_bind_lease", { p: binding }); } catch { fail("lease.bind-ambiguous"); }
      if (result?.error || result?.data?.runId !== binding.runId || result.data.bound !== true) fail("lease.bind-unconfirmed");
    },
    async end(binding) {
      let result;
      try { result = await client.rpc("qa_end_lease", { p: binding }); } catch { fail("lease.end-ambiguous"); }
      if (result?.error || result?.data?.runId !== binding.runId || result.data.ended !== true) fail("lease.end-unconfirmed");
    },
  };
}
