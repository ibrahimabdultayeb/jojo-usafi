# Lease policy inspector contract

DEVELOPMENT ONLY: 02 is the base inspector; Lead reports it installed on 10 Dec.
BE-14 upgrade 04_qa_inspector_bucket_scoping.sql is authored, UNAPPLIED.
Install only after 01 using the same independently verified development project,
database markers and owner SQL Editor procedure in design.md. Never production.

RPC: qa_inspect_lease_policies(), no caller bucket or project parameters.
Returns {projectRef,bucket,publicPolicies,browserWritePolicies,status,evidence,
candidatePublicPolicies,candidateBrowserWritePolicies}. Exact projectRef is
dyjhacbbedytcstxxjzl; bucket is qa-mutation-leases. The two policy fields are
numeric 0 ONLY when every candidate is absent or proven excluded, otherwise the literal
string "unprovable". QA's existing strict ===0 predicate already fails closed.

Read-only STABLE SECURITY DEFINER, empty search_path, service_role-only EXECUTE.
It scans pg_policy for BOTH storage.objects and storage.buckets. PUBLIC (OID 0),
anon/authenticated and their inherited roles are considered. ALL/INSERT/UPDATE/
DELETE policies count as candidate browser writes; all PUBLIC/anon policies
count as public candidates. RLS absence, missing tables and browser ownership/
bypass also make the response unprovable. Authenticated SELECT-only policies are
not public policies or write policies and do not affect these two counts.

BE-14 reads pg_policy and pg_get_expr with pretty-printing disabled. Full-string
anchored patterns accept only bucket_id = ANY (ARRAY of plain text literals) or
bucket_id = a plain text literal. A bare guard is a one-term conjunction. Otherwise
the guard must be first in a two-term AND, followed only by one of the exact
jojo_manages_catalogue()/jojo_is_owner() scalar SELECT checks supplied by Lead
(with optional public qualification). The tail cannot widen the guarded set;
its permission semantics are not evaluated or trusted as the exclusion proof.
Other tails/subqueries, OR, functions/casts on bucket_id, nonliteral arrays,
escaped/unusual literal names and lease-bucket membership remain unprovable.
Only [A-Za-z0-9_-]+ literal names are recognized; this intentionally small grammar
can reject safe unfamiliar policies. Whitespace is normalized before matching.

Every non-null clause must independently prove exclusion. SELECT/DELETE require
USING only, INSERT requires WITH CHECK only, UPDATE requires BOTH. Missing or
unexpected clauses, ALL, RESTRICTIVE and storage.buckets candidates refuse.
Candidate counts remain diagnostic totals; only all-excluded candidates AND all
existing RLS/role/ownership checks passing produce proven numeric zeros.
Evidence retains policy/table/command, permissiveness, both deparsed expressions,
excluded/unprovable result and its reason. Never evaluate policy SQL dynamically.

Apply 04 after installed 00–03 as the same owner; CREATE OR REPLACE preserves
ownership and the same signature/ACL contract. 02 stays unchanged for provenance;
fresh installations also apply 04 last. No storage policy is changed or dropped.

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
