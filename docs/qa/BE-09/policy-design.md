# Lease policy inspector contract

UNAPPLIED / DEVELOPMENT ONLY: supabase/dev-only/02_qa_storage_policy_inspector.sql.
Install only after 01 using the same independently verified development project,
database markers and owner SQL Editor procedure in design.md. Never production.

RPC: qa_inspect_lease_policies(), no caller bucket or project parameters.
Returns {projectRef,bucket,publicPolicies,browserWritePolicies,status,evidence,
candidatePublicPolicies,candidateBrowserWritePolicies}. Exact projectRef is
dyjhacbbedytcstxxjzl; bucket is qa-mutation-leases. The two policy fields are
numeric 0 ONLY when the catalogue proves no relevant policy, otherwise the literal
string "unprovable". QA's existing strict ===0 predicate already fails closed.

Read-only STABLE SECURITY DEFINER, empty search_path, service_role-only EXECUTE.
It scans pg_policy for BOTH storage.objects and storage.buckets. PUBLIC (OID 0),
anon/authenticated and their inherited roles are considered. ALL/INSERT/UPDATE/
DELETE policies count as candidate browser writes; all PUBLIC/anon policies
count as public candidates. RLS absence, missing tables and browser ownership/
bypass also make the response unprovable. Authenticated SELECT-only policies are
not public policies or write policies and do not affect these two counts.

No literal bucket-name matching, regex proof, dynamic expression execution or
anonymous write canary. Any relevant policy, including one apparently restricted
to another bucket or a restrictive FALSE policy, is conservatively unprovable.
This may block a project with safe existing media policies. Do not delete or
weaken those policies to make the check green. A later reviewed semantic proof
or an isolated project is required; this authoring task does not promise that
the current project's bucket can be provisioned.

Exact Lead verify after apply: inspect pg_proc/ACL for the zero-argument signature,
SECURITY DEFINER, STABLE, empty search_path and no browser/PUBLIC EXECUTE.
Invoke as service_role via the reviewed adapter; confirm exact projectRef/bucket,
status and numeric zeros before provisioning. An unprovable response is BLOCKED.
The RPC can inspect policies before the bucket exists. It does not prove the
bucket is private: QA must retain getBucket/create-on-404/re-read checks and check
policy evidence again afterward. Configuration must stay frozen during a run;
a point-in-time inspector is not a lock against privileged policy changes.

QA integration: in provision-lease-bucket.mjs supply inspectPolicies that invokes
client.rpc("qa_inspect_lease_policies"), rejects any error/malformed result, and
returns data unchanged. Keep target verification and exact zero checks; also
require status==="proven". Register no mutation gate from inspection alone.

Offline tests inspect contract boundaries; no catalogue call has run.
Storage schema is treated read-only, consistent with:
https://supabase.com/docs/guides/storage/schema/design
