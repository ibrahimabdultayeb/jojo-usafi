# QA-01c attestation proof

9 December 2026. Synced base: 1a4dc89a13b6fe775d745d10a7bc3a6041544780.

## Live GET — PASS
Started `npx next dev -p 3003` in this worktree, using injected server environment.
Ran `node scripts/lib/prove-attestation.mjs`. verifyConfiguredTarget passed against
the real server route. BASE_URL and QA_APP_ORIGIN are set to the local port inside
this read-only proof. No CLI link was used. No configuration values or response
body were printed by the proof.

## Refusals — PASS
Wrong expected app origin is rejected before the request. Injected redirect failure
and non-staging response are rejected. These are isolated fakes, not hosted
non-staging endpoints. The proof imports only target verification: no lease,
credential, fixture, SQL or Auth write adapter is loaded.

## Environment
Names observed in Granular's terminal: APP_ENV, NEXT_PUBLIC_SUPABASE_URL,
NEXT_PUBLIC_SUPABASE_ANON_KEY. SUPABASE_SERVICE_ROLE_KEY is absent.
No .env files created or read by the proof.

## Evidence limits
Live unauthenticated GET plus isolated negative checks. Not authenticated E2E,
browser assertions, screenshots or a shared-data run. CLI-based work remains
BLOCKED until the operator logs in and links the recorded development ref.
