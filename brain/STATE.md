# State

Prepared 9 December 2026 (Africa/Nairobi). Read [[WORKFLOW]] before changing code.

## Verified repository context

- Repository: https://github.com/ibrahimabdultayeb/jojo-usafi
- Application base: `release/storefront-staging` at
  `83a5ca5f2b4c99d6804ba84213a300d8b71065bf`, checked against GitHub while preparing
  this setup. Fetch and inspect again before beginning later work.
- This setup branch: `setup/granular-workspace-2026-12-09`.
- Staging URL recorded by the project:
  https://jojo-usafi-git-release-storefront-staging-mushus.vercel.app
- Hosted development Supabase ref: `dyjhacbbedytcstxxjzl`.
- User-selected Windows folder: `C:\Users\ADMIN\Jojo-Usafi`, directly inside
  the ADMIN user folder. This supersedes earlier Documents/JARVIS path suggestions.
  This is the requested destination; its creation on the PC remains unverified.
- Stack at the base: Next.js 15, React 19, TypeScript, Tailwind 4, Motion, Supabase
  Auth/PostgreSQL/Storage, Vercel, Google Sheets catalogue sync, Vitest/Playwright.
- User owns Granular Pro, ChatGPT Pro ($200/month) and Claude Max ($100/month).
  On this setup conversation the user reported Claude and Codex already connected
  in Granular. Their account tests, selected models and this PC are not verified
  by a repository commit; verify them in Granular.

## Last implementation evidence, not a new test run

`docs/ADMIN-STATES-2026-12-01.md` records the cardless workspace loader, pending
navigation, fixed-size button feedback, full-height empty results, preserved form
inputs on failure, notifications and sidebar preference restoration. It records
260 passing tests, type/lint checks, a build and isolated component visual checks.

Those visual checks used synthetic data and zoom-based width checks. The staging
admin session was signed out. Real authenticated end-to-end workflows and Next
navigation latency remained unverified. Do not convert those observations into
an assertion that the current live application is production-ready.

## Specialist team checkpoint — 9 December 2026

The user explicitly requested useful specialists and concurrent work. The former
two-session setup is superseded by [[TEAM]]: one coordinator and seven specialists,
with separate implementation worktrees and shared-data test serialization.
Role prompts, a Granular activation prompt and [[TASKS]] are prepared in this branch.

Six parallel read-only specialists reviewed SEO, UX/states, backend integrity,
QA/release coverage, accessibility/performance, and content/localisation. Findings
and exact source locations are recorded in the
[team audit](../docs/TEAM_AUDIT_2026-12-09.md). This was a source review, not a live
site audit. No application fixes, database changes or authenticated browser test
results are claimed by this setup checkpoint. The read-only translation-key check
passed (275 keys); its coverage limitation is recorded in the audit. Specialists
ran in the preparation session, not in the user's native Granular app.

A separate QA review checked team instructions. Its two findings were addressed:
all first-wave workers use one exact setup commit, and the safety restriction
explicitly includes database suites and account resets as well as browser gates.
Documentation links/task references and configuration syntax passed validation.

Highest-priority leads: QA cleanup/target binding and false-pass reporting,
direct lifecycle-write permissions, checkout replay and expiry races, and admin
error/denied states. SEO has concrete product-content and indexing work; it does
not yet have Search Console evidence or verified search-demand estimates.

## Work that remains

1. Verify the local checkout and both subscription accounts; get a local preview.
2. Activate the roles in [[TEAM]] and claim the first independent tasks in [[TASKS]].
   Fix the QA harness before using its existing shared-data mutation gates.
3. Reproduce and fix the scoped dashboard, backend, SEO and content findings.
   Test admin orders, inventory and permissions with designated development data
   and authorised test accounts. Keep real Owner credentials out of agent output.
4. Complete the current [launch checklist](../docs/LAUNCH_CHECKLIST.md), including
   real business contacts, delivery areas/fees, approved prices and stock counts,
   reservation expiry/scheduling, duplicate-submit and rate-limit review.

Historical catalogue counts (201 total, 95 public, 106 missing images) and the
`EP01-A01` price concern are audit leads, not freshly queried database facts.
Never repair a suspected business value by guessing.

## Where to find evidence

- [Latest documented dashboard states](../docs/ADMIN-STATES-2026-12-01.md)
- [Earlier full audit](../docs/AUDIT-2026-11-19.md)
- [Launch gates](../docs/LAUNCH_CHECKLIST.md)
- [Business rules](../docs/BUSINESS_RULES.md)
- [Testing requirements](../docs/TESTING_REQUIREMENTS.md)
- [Specialist source audit](../docs/TEAM_AUDIT_2026-12-09.md)
- [Task queue](TASKS.md)

## Handoff format

For each completed task record the branch and commit, concrete issue and outcome,
changed paths, commands actually run, screenshot/trace paths, checks still pending
and next task. Keep this section short; put larger evidence in `docs/qa/`.

## Workspace activation checkpoint — 9 December 2026 (user's PC)

Recorded by a Granular Claude session that is not the workspace boss. Observed:

- `C:\Users\ADMIN\Jojo-Usafi` was empty; `setup/granular-workspace-2026-12-09`
  was cloned into it from the GitHub origin. Checkout clean at `c85a1c9`, in sync
  with `origin/setup/granular-workspace-2026-12-09`.
- `npm ci` installed 377 locked packages (Node 24.19.0, npm 11.17.0). npm left the
  `unrs-resolver` postinstall script unapproved; confirm `npm run lint` before
  relying on it. Codex CLI 0.170.0 and Claude Code 2.1.293 are installed.
- `%LOCALAPPDATA%\ms-playwright` exists (browser versions unverified). Port 3000 free.
- Development variables come from Granular's project-scoped Vault (no `.env.local`):
  `NEXT_PUBLIC_SUPABASE_URL` (matches the recorded development project),
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the project's `sb_publishable_` key — every
  consumer passes it straight to `createClient`, so no legacy JWT key is needed)
  and `APP_ENV=staging`. `node scripts/granular-preflight.mjs`: 0 blockers.
- `npm run dev` runs in a Granular terminal tab on port 3000 (Next.js 15.5.25).
  `GET /` and `GET /admin/sign-in` both returned HTTP 200 and the storefront is
  open in Preview. Authenticated admin workflows were not exercised.
- Granular reported that a boss session already exists in this workspace, so this
  session could not be promoted. Team activation (`docs/GRANULAR_TEAM_START.md`)
  must be pasted into that boss session.

## Team activation — 9 December 2026

Lead is this Granular boss session on Claude Max (the user reassigned Lead from
Codex). Seven native worker sessions were created with explicit engines, as
reported by Granular at creation — Codex: Jojo — Frontend, Jojo — Backend,
Jojo — QA, Jojo — Accessibility & Performance; Claude Max: Jojo — Design Critic,
Jojo — SEO Researcher, Jojo — Content & Localisation. Each works in its own
branch/folder from `dd96ea9`; first-wave claims, branches and owned paths are in
[[TASKS]]. Git identity for this repository is set locally to the user's GitHub
noreply address (no global change). The main checkout keeps `npm run dev` on
port 3000 for Preview; workers use 3001–3007.

Still pending on the PC: the user's own confirmation of both AI-account cards in
Settings → AI accounts, live database gates (after QA-01 merges and Lead grants a
serialized run), and a designated development staff account for authenticated
admin evidence. This setup branch changes guidance and adds a read-only
diagnostic; it does not change the website or its database.
