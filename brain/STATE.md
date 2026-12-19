# State

Prepared 9 December 2026 (Africa/Nairobi). Read [[WORKFLOW]] before changing code.

## Five-litre product photography

19 December 2026. The [local photo handoff](../image-studio/CHECKPOINT.md) contains 45 upload-ready photos with product-specific reflected light. Eleven products need identifiable fronts and two need liquid-colour confirmation. The website upload is pending.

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

## Integration checkpoint — 9 December 2026 (first wave)

Merged into `setup/granular-workspace-2026-12-09` after Lead reviewed each exact
diff; combined gates green after every merge (typecheck, lint, `npm test`,
`i18n:check`, `schema:check`; `node --test tests/qa/*.test.mjs` for QA):

- BE-01 — forward migration `20261209120000_lifecycle_write_boundary.sql`
  (direct order state/payment/stock writes revoked for staff; annotations kept),
  24 role scenarios authored in `tests/db/17-lifecycle-bypass.test.ts`. APPLIED to dev
  10 Dec by Lead (Management API; privileges verified; recorded in schema_migrations);
  live scenario run pending QA-01. Follow-up BE-06 (ledger/history inserts) queued.
- AP-01 — `LanguageGate` focus containment/inertness via `src/lib/a11y/modal-focus.ts`;
  8/8 isolated Playwright matrix (EN/SW × 390/1440 × motion). No AT testing yet.
- QA-01 (two checkpoints) — see [[TASKS]]: every shared-data gate and direct script
  entry point now exits BLOCKED before any write; safety primitives in place.
  Lead added the staging-only `GET /api/qa/target` attestation route.
- CONTENT-01 — homepage control contract, fixtures, Owner questions Q1–Q4
  (`docs/qa/CONTENT-01/questions.md`), implementation brief → Frontend (UI-03).
- UI-01 — catalogue identity failures fail closed; inventory/media forbidden,
  empty, filtered-empty, unavailable, loading and slow states on the shared
  cardless system, EN+SW, 7 widths in an isolated harness; build passes.
- SEO-01 — staging closed; utility pages `noindex` (and fetchable); sitemap never
  publishes a healthy-looking partial list; `sw-TZ` single locale-code policy.
- Lead — Windows CRLF fix in `scripts/schema-check.mjs`; repo-local Git identity.
- CONTENT-02 (`77b6023`) — product badges follow the page language (Kiswahili
  "Inayouzwa zaidi" / "Imechaguliwa" await native review); Kitchen footer link and
  shop filter appear only when a Kitchen-brand product is public; showroom copy now
  in `i18n:check` (342 keys in sync).
- UI-03 (`c7bedb1`) — Website settings show six switches that each control a real
  homepage section; the dead "Best sellers" / "Category product rows" switches are
  gone; product shelf follows the Featured switch alone; "Best sellers first" sort
  label (EN). Public homepage order verified unchanged in EN+SW.
- ADM-01/02 (10 Dec): Backend mapped 135 admin workflows (docs/qa/ADM-01/WORKFLOWS.md:
  40 OK / 2 BROKEN / 15 RISK / 78 NEEDS-LIVE-TEST) + offline fixes (694→712 tests). Migration
  `20261210100000_sheet_conflict_resolve_atomic` (Sheet-conflict choices atomic) — Lead fixed
  audit actor_type 'admin'→'staff' (live enum actor_type = customer|staff|system|sync), APPLIED
  to dev, verified (postgres owner, SECDEF, search_path='', EXECUTE authenticated only),
  recorded. Live signed-in acceptance pending: Owner choosing A (Docker local DB) / B (look-only
  account on dev). Read-only schema snapshot: docs/qa/ADM-01/live-schema.json.
- MODEL POLICY (Owner, 10 Dec — replaces the 9 Dec "all Opus" rule; Claude limits kept
  running out): pick per task via send_task model/effort. Haiku 5.5 + low = mechanical
  re-runs/tidying; Sonnet 5.5 + medium = normal build/fix/review; Opus only for genuinely
  hard work. No duplicate verification runs. Ask Owner about Codex/Gemini accounts.
- Repo-local `git config core.editor true` (Lead, 9 Dec): a `git merge` without
  `--no-edit` had opened vim in Frontend's terminal at 20:51 and silently blocked
  every later command. With a no-op editor git can never wait for typing again;
  workers still use `--no-edit` / `-m`. Revert with `git config --local --unset core.editor`.
- BE-02 + CAT-01 + BE-07 (`f1ee53d`) — cards/cart now show the payable (offer)
  price checkout charges; keyed, service-only `jojo_place_order_attempt` with a
  private saved-confirmation store (migration `20261209121000`, APPLIED to dev 10 Dec:
  service_role-only EXECUTE verified, recorded, PostgREST reloaded);
  cutover parked in `supabase/deferred/`.

**Owner decisions — 9 Dec 2026 (evening):**
- Descriptions: pilot = Chap Chap Dishwashing Liquid Lemon Fresh (5LT, 750ML); the team
  drafts EN+SW, the Owner approves before anything goes live (CONTENT-09); add a
  "DESCRIPTION SW" Sheet column (code support BE-12); rewrite EP10-A02 Bubbles Shower
  Gel text without health claims.
- Image resizing ON: Vercel `jojo-usafi` env `NEXT_IMAGE_OPTIMIZATION=on` (preview +
  production) set by Lead; takes effect on the next deploy of the AP-02 code.
- Admin catalogue must show the catalogue, never a false empty state; empty-state
  button → the catalogue (UI-14).
- Kiswahili review: done by the team at the Owner's request (CONTENT-08), not an
  external native speaker.
- Supabase connector signed in on claude.ai — loads in a NEW chat session.
- Vault (9 Dec, Lead verified names only): `APP_ENV`=staging, `NEXT_PUBLIC_SUPABASE_URL`
  (dev ref `dyjhacbbedytcstxxjzl`), `NEXT_PUBLIC_SUPABASE_ANON_KEY` (new `sb_publishable_`,
  works: 95 public shelf products), `SUPABASE_SERVICE_ROLE_KEY` = NEW secret key
  (`sb_secret_…`, replaced the disabled legacy JWT; Lead verified 10 Dec with one
  read-only count → 200-range reply, 201 products in `products`).
  GOTCHA: Supabase refuses secret keys (401, empty body) when the caller looks like a
  browser. PowerShell's Invoke-WebRequest/RestMethod default User-Agent starts with
  "Mozilla" → ALWAYS pass `-UserAgent '<label>'` with the secret key. Node/supabase-js
  calls are unaffected.
  RESOLVED 10 Dec: Owner replaced Vercel preview `SUPABASE_SERVICE_ROLE_KEY` with the
  `sb_secret_` key; Lead redeployed staging (same commit 83a5ca5, `release/storefront-staging`)
  as `dpl_3wbg3pj7siYMwgGXFSgs9wXdzS7F` — READY, aliased to the staging URL (10 Dec).
  Vercel facts (checked 10 Dec, no decrypt): team `mushus` (team_ZkHIWzbs0aya4euJrljWx6pB),
  project `jojo-usafi` (prj_p8Gif7dd284umlQXLVTZw3i1RnyC); the key is type "sensitive"
  (unreadable even in the dashboard), Preview only, saved 11 Sep 2026 and never edited.
  No Vercel token in the Vault → Lead cannot copy the key across without exposing it.

**DEPLOY GATE (from `f1ee53d`):** main's checkout action now REFUSES keyless forms
and calls an RPC that does not exist until `20261209121000` is applied. Do NOT push
or deploy main until (1) Frontend's keyed client UI-07 is merged — DONE 9 Dec — and
(2) the expansion migration is applied in the authorised workflow — DONE 10 Dec (Lead,
Owner-approved). Gate now = Owner says deploy + Vercel `SUPABASE_SERVICE_ROLE_KEY` replaced
with the `sb_secret_` key (checkout server calls need it). Cutover only after every
legacy caller is migrated (list in `supabase/deferred/README.md`).

Website behaviour visible to customers is unchanged except the keyboard-safe
language chooser; admin error/denied screens are improved. Nothing is deployed.

Inputs the first serialized database run still needs (bundle, asked once):
`SUPABASE_SERVICE_ROLE_KEY` in the project Vault (DONE 10 Dec, verified). 10 Dec: Owner said
"yes" to QA setup; Lead ran `provision-lease-bucket.mjs` → `BLOCKED: target.app` (no writes):
Vault lacked `BASE_URL` + `QA_APP_ORIGIN` (ADDED 10 Dec, both `http://localhost:3003`;
`SUPABASE_ACCESS_TOKEN` also added → Lead runs SQL via `tmp/db-setup/run-sql.ps1`, locked to
the Jojo ref; token also reaches "Mushus Invoicing" — Owner keeps it ON PURPOSE for
that project too; don't ask again to delete it).
Step 3 FAILED: hosted Supabase refuses `ALTER DATABASE … SET app.settings.*` (42501) →
BE-13 (Backend, Sonnet) replaced markers with an owner-installed table; merged + Lead
reviewed. 10 Dec Lead applied dev-only 00→03; steps 3–7 DONE except: one-row verify
(`tmp/db-setup/verify-summary.sql`) all green BUT `qa_inspect_lease_policies()` =
"unprovable" — the 4 storage.objects media policies are all literally scoped to
`bucket_id = ANY(ARRAY['product-media','brand-media','site-content'])`, so they can't touch
the lease bucket; the inspector just can't parse it. BE-14 (Backend, Sonnet) running: new
`04_qa_inspector_bucket_scoping.sql` — merged, Lead reviewed + APPLIED 10 Dec: inspector
"proven", 4/4 media policies "excluded", zeros. Step 9 attestation PASS (main copy, dev on
3003; a stale QA-worktree dev server from 9 Dec 21:21 held 3003 and was stopped). Step 10
PASS: private `qa-mutation-leases` bucket created + verified. QA-01 steps 2–10 DONE.
REMAINING: step 9's Storage upload-metadata mapping check, step 11 offline checks, step 12
first serialized leaf run (writes QA fixtures to dev) — QA owns, Lead supervises.
Checklist steps 3, 5–7 (`docs/qa/QA-01/first-run-checklist.md`: DB markers, migration `20261209121000`,
dev-only SQL 01–03, verify, schema reload) are not done — they need a SQL route (no
Supabase tools in this chat). A private Storage bucket
`qa-mutation-leases` (Lead provisions via QA's script once the key exists);
possibly a Supabase CLI link for SQL cleanup (QA-01c decides); designated
development Manager/Order-staff QA identities (run-created by the harness where
possible). Owner decisions Q1–Q4 from CONTENT-01 remain open.

## BE-12 authored checkpoint

Backend branch: BE-11 b94132b followed by BE-12 optional DESCRIPTION SW support.
Offline evidence: typecheck/lint, 617 tests and static schema check passed.
No live writes, SQL execution or storefront wiring. See
[BE-12 handoff](../docs/qa/BE-12-report.md) for scope, limits and review next steps.

## PRODUCTION LAUNCH — 15 December 2026

- Owner chose to PROMOTE the existing Supabase project (`dyjhacbbedytcstxxjzl`) to production after a launch reset:
  deleted all orders (12), order items/events, customers (8), checkout attempts and inventory_movements (233);
  every inventory row set to on_hand 0 / reserved 0 (ledger matches); dropped the `jojo_qa` schema and `qa_*` functions
  and triggers; deleted the QA/fixture auth logins and the `qa-mutation-leases` bucket. Kept: catalogue (201 products),
  190 description rows, 95 images, settings, audit/sync history, 3 resolved conflicts, deactivated old fixture staff rows
  (audit is append-only so they cannot be deleted).
- Code: `src/lib/environment.ts` no longer refuses this project in production (previews are still barred from APP_ENV=production).
- Vercel: production env now has the Supabase, Sheet and service-role settings plus `APP_ENV=production` and
  `NEXT_PUBLIC_SITE_URL=https://jojo-usafi.vercel.app`; Vercel login wall switched to previews only.
  Production deployment `dpl_3YeWrcr1tNaJwgbMuVtDfDzCaXbv` (commit 8e2d23a) is LIVE at https://jojo-usafi.vercel.app
  (English at the root, Swahili under /sw). Robots allow indexing; sitemap OK.
- Admin accounts: ibrahimtmlp@gmail.com (Owner), mushu.tn@gmail.com (Owner), iabdultayeb@gmail.com (Owner),
  ibrahimtmlp+jojo-admin@gmail.com (Order staff). Passwords were shared in chat — change them.
- STILL PLACEHOLDER: delivery zones/fees (Upanga, Mikocheni, Masaki, Kariakoo — dev fixtures), shop phone/WhatsApp/email/address,
  opening stock (all 0), Sheet `DESCRIPTION` / `DESCRIPTION SW` columns (fill from docs/content/descriptions-final.csv).

## Product photos — 19 December 2026

45 Image Studio 5L photos (image-studio/5l-lime-and-lotion/5L-website-photos.zip, 1024x1024 lossless WebP,
incl. refined Lime colours and Lumira lotion) are LIVE as the primary photo of every 5L SKU (EP01-A02 ... EP21-A02).
Uploaded to bucket product-media at new content-addressed paths `<SKU>/<sku>-primary-<sha8>.webp`, new media_assets
rows, and each product's primary product_media link repointed. Old assets were KEPT (rollback = repoint the link).
Next image optimisation serves ~20 KB WebP from the 600 KB originals. Script: tmp/db-setup/replace-5l-photos.mjs.

## Admin audit 2 release — 19 December 2026

- Production deployment `dpl_FxV1UsPUQ2g2HF9sCEbSeCAiB73i` (commit `a381c51`) is LIVE at https://jojo-usafi.vercel.app.
  Ships: navy Super Admin theme, list toolbars, simplified product editor, activity details, staff last-seen, sync timeout +
  per-column sync breakdown, logo upload + website draft/preview/publish, first-party analytics (Overview + Website Journey),
  storefront product/card changes, QA fixes F01–F06 (Order staff no longer see customer spend totals; "Send out again"
  after failed delivery; one AOV definition and aligned report counts; setup page contrast; single activity entry for
  publish/logo). Gates: tsc, eslint, i18n 858 keys, 1,014 tests, build; preview + production smoke checks 200.
- Live migrations applied and recorded: `20261220100000`, `20261220110000`, `20261220120000`, `20261221100000`.
- Analytics counts from this deploy onward. Plan + status: `docs/plans/ADMIN-AUDIT-2-PLAN.md`.
- Before launch: remove demo data (`scripts/demo-data/lead.ps1 -Action Remove`), review and activate the 47 inactive
  delivery zones (fees are estimates), add real contacts/Instagram, change staff passwords, decide the analytics privacy
  notice. Label-claims DB reload (CONTENT-12) was interrupted — rerun only with Owner approval.

## Admin charcoal design restored — 19 December 2026

Owner disliked the navy ADM-THEME-3 look and approved restoring the previous charcoal admin (commit `e9c7033` look) with all
new features kept. LIVE via `dpl_DADZHBSYMs87EcRujoWctyNaTXSG` (commit `cd16185`, Owner asked to skip the preview). Evidence:
`docs/qa/ADMIN-DESIGN-RESTORE/`. Website audit (30 storefront items) LIVE via `dpl_Dpo8mgEKZy2vqop3CWn2Y2aArJAF` (commit `96c16d4`, Owner said go live at 28/30 independently passed); follow-up with items 27/29 LIVE via `dpl_CwPnQ8bTYBpf5bLjuarevAQnu9EF` (commit `13f06d5`) — all 30 items independently verified PASS. Owner round 2 LIVE (`5617ea6`): shelf + Surfex reverted to pre-audit (shelf has a custom brand scrollbar), full-screen blue Shop by need, Why Jojo removed (admin switch gone, DB untouched), smooth product-page add-to-cart width glide and size switching — independently verified — plan `docs/plans/WEBSITE-AUDIT-NEW-PLAN.md`.

## QA-03a isolated local database — 10 December 2026
Owner-authorised Docker route completed in granular/jojo-qa-902893; tested runner 74c9255.
Local PostgreSQL 17 applied all 25 migrations; 18 DB suites / 325 tests PASS, zero failures.
Two external Sheet suites and one deferred cutover case remain skipped (4 tests total).
Shared dev was not accessed. Shared gates remain unchanged; local runners scrub Vault credentials and pin loopback/Docker.
Local stack left running on 127.0.0.1 ports 54321-54324 and 54327 with disposable catalogue/staff/order fixtures.
No app/migration changes or reproduced app/DB bugs after local setup and test fixes. Next: local admin browser E2E.
Commands, evidence and Windows Vector limitation: [QA-03a report](../docs/qa/LOCAL-DB/REPORT.md).

## BE-15 checkpoint - 14 December 2026

Approved EN/SW descriptions wired through the public catalogue, ProductView/cards and SEO.
One-off loader authored but not run; existing product_content locale rows need no new
migration. All five requested offline gates pass (774 tests). See
[BE-15 report](../docs/qa/BE-15/REPORT.md) for exact EN three-way sync and SW blank-cell
rules. No hosted access or deployment; Lead must reconcile Sheet/data before rollout.

## BE-16 checkpoint - 14 December 2026

Owner-authenticated zero-opening-stock script authored through jojo_count_stock only.
Reserved stock is skipped; unsupported locations and existing ledger drift are blockers.
Typecheck/lint and 792 offline tests pass; no real database execution. Lead commands
and limitations: [BE-16 report](../docs/qa/BE-16/REPORT.md).
