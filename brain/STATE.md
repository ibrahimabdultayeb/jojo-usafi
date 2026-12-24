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

## Admin redesign rollout, live in waves — 20 December 2026

- The owner asked for the redesign to go LIVE and wants to come back to the final version in production. Lead deploys each
  verified wave with the Decisions.md process (5 checks → normal push → Vercel production deployment of that commit → READY → smoke).
- Wave 1 LIVE: `dpl_Evg8btYwNYa6nYNPGeSjpXJyKCkX`, commit `15bf208` (109 commits after the previous live `46ce82b`).
  Ships: new sidebar, full Kiswahili admin, kit, redesigned Orders list, Products and Store Settings, Rubber Segment filters.
  Checks: typecheck, eslint src (0 errors), i18n 1,736 keys, 1,128 tests, build. No migrations (none since `20261221100000`, already
  live). Smoke: / /sw /shop /track-order 200; admin routes 307 to sign-in; no runtime errors.
- Wave 2 LIVE: `dpl_FQvLhAQjGCHaqbC1BKrWztQ2kw62`, commit `ac1cb40`: theme B · Navy rail across the admin and sign-in,
  Hugeicons AdminIcon set (2 new MIT dependencies), Segment filters. Checks: typecheck, eslint (0 errors), i18n 1,736,
  1,132 tests, build. Smoke 200/307 as expected; no runtime errors; live sign-in visually checked.
- Wave 3 LIVE: `dpl_2rMrsktokcbUCHU5w1wqgJhrynMq`, commit `f282901`: Products and Store Settings get Segment pills and
  Hugeicons (distinct Archive/Unarchive). Same 5 checks (1,132 tests, build); smoke OK.
- Wave 4 LIVE (21 Dec, owner's standing go-live approval): `dpl_9uxFFGK8MJbB6JhDg1RR5F9HqPbf`, commit `8cd1db5` (65 commits after
  `f282901`). Ships: redesigned single-order page, combined polish (44px targets, filters), list alignment + React Bits animated
  lists + TZS everywhere, chart kit (not yet on the Overview), functional-audit fix H1 (stock-receipt retry can't double-count),
  analytics S0a (staff devices + automated browsers not counted; empty-cart checkout no longer counted), S0b (test windows
  excluded), S1 verdict library, S2 Progress data. Checks: typecheck, eslint src (0 errors), i18n 1,871 keys, tests, build.
  Live migrations applied with `scripts/release/live-migrations.ps1` and recorded: `20261221100100`, `20261221153950`,
  `20261221153951`. Set live `progress_settings.web_counts_from = 2026-12-28` (Monday after S0a went live; undo = set null);
  `trading_since` left null (first non-demo paid completed order). Smoke: / /sw /shop /track-order 200, admin 307, no runtime errors.
- Wave 5 LIVE (21 Dec): `dpl_7q5gXE4AqTy5KxD6giCHZ1aGtJAy`, commit `308ad54`. Ships the rebuilt Overview: "Right now" queue
  cards (real wait times, TZS), "At a glance" KPIs with gap-safe mini lines whose points sit on bar centres, paired daily bars
  (this vs previous period) with a shared day cursor, pipeline/seller/stock meters, shared animated rows. Also the S0a browser-check
  report. Checks: typecheck, eslint src (0 errors), i18n 1,894 keys, tests, build (227 pages). No new migrations. Smoke 200/307, no runtime errors.
- Wave 6 LIVE (21 Dec): `dpl_2CoKDtDsKD6edChmnZgyJGunmTJ1`, commit `3cf146b`. Ships analytics S3, Progress page v1 at
  /admin/more/analytics/progress (weekly scorecard, week strip, 13-week lines; "Too early" until 11 Jan 2027; no money rows for
  order staff; linked from Reports, Website Journey and More). SW verdict wording is a DRAFT pending native review (list in
  docs/qa/ANALYTICS-S3/REPORT.md). Checks: typecheck, eslint src (0 errors), i18n 1,954 keys, tests, build. No new migrations.
  Smoke 200/307, no runtime errors.
- Wave 7 LIVE (21 Dec): `dpl_Lod2TQnpHFzs2t3sSP6E2318N634`, commit `6f2e60a`. Ships analytics S0c, tagged-link capture:
  ?src= checked against the fixed list (unknown → other), web_events.campaign, p_campaign ingestion, a campaign filter and
  campaign rows in the sources report data (no screen yet; that is S14). Live migration `20261221180000_web_campaigns` applied and
  recorded (rollback: docs/qa/ANALYTICS-S0c/rollback.sql). Checks: typecheck, eslint src (0 errors), i18n 1,954 keys, tests, build.
  Smoke 200/307 (incl. /shop?src=wa-status), no runtime errors.
- Wave 8 LIVE (21 Dec): `dpl_8z1LCyzyKrRkyb85B5HGcBuczXzf`, commit `fbfbeb0`. Ships analytics S4: Overview "Last week / This
  week" card (completed orders, visits, conversion with S1 verdicts) and KPI cards use S1 sample checks instead of raw ▲/▼ %
  (2 → 5 shows "Too early"); previous values stay visible. Checks: typecheck, eslint src (0 errors), i18n 1,975 keys, tests
  (1,287), build. No new migrations. Smoke 200/307, no runtime errors.
- Wave 9 LIVE (21 Dec): `dpl_6cjNwpMyrvhWjwNVazorqSpbrJz5`, commit `4d652a5`. Progress wording: 0 and 1 read as words
  ("No orders yet", "Only 1 order") in EN/SW; SW verdict badge no longer overlaps the measure name. Checks: typecheck, eslint
  src (0 errors), i18n 2,002 keys, tests, build. No new migrations. Smoke 200/307, no runtime errors.
- Wave 10 LIVE (21 Dec): `dpl_HE5fokN56cRM3cQvj4bdrdwpcs58`, commit `63978db`. Ships analytics S6: "Today in brief" morning
  briefing under the Overview greeting (max 5 linked sentences, role-aware money, EN/SW plurals, All-quiet case; SW pending
  native review in docs/qa/ANALYTICS-S6/REPORT.md). Its run-out sentence uses a local pace rule until S7's forecast replaces it.
  Checks: typecheck, eslint src (0 errors), i18n 2,048 keys, tests (1,336), build. No new migrations. Smoke 200/307, no runtime errors.
- Wave 11 LIVE (21 Dec): `dpl_H87tBd3TZ3dC9Wt8rryxBipBH1km`, commit `98fe708`. Overview weekly card links to the matching
  Progress week ("See progress →" / "Tazama maendeleo →", every role). Checks: typecheck, eslint src (0 errors), i18n 2,049 keys,
  tests (1,337), build. No new migrations. Smoke 200/307, no runtime errors.
- Wave 12 LIVE (21 Dec): `dpl_GAQDAUopALe4GpECURS5cTEz9S6W`, commit `888d226`. Ships analytics S7: Reports → Reorder list
  (also under More for order staff): true in-stock pace over 28 days (90-day fallback marked), run-out, order-by, suggested
  quantity, Receive stock links; lead-time and cover settings (default 3 days lead, keep 14 days). Live migration
  `20261221190000_stock_forecast` applied and recorded (rollback: docs/qa/ANALYTICS-S7/rollback.sql). Overview Stock watch and the
  briefing still use the old pace until Frontend's queued switch. Checks: typecheck, eslint src (0 errors), i18n 2,100 keys,
  tests, build. Smoke 200/307, no runtime errors.
- Wave 13 LIVE (21 Dec): `dpl_6QTYtgAgytsnR6gZKgAGbJiRsHwf`, commit `e2215f2`. Ships analytics S10: "What changed" on Progress
  (sales split into orders vs average order, products and categories that moved by S1 rules, "At the same time" Activity Log,
  stock-out and holiday notes; never "because"). No migration. Order-side split and source/device/language shifts deferred (need
  more data). 29 new SW sentences pending native review (docs/qa/ANALYTICS-S10/REPORT.md). Checks: typecheck, eslint src
  (0 errors), i18n 2,134 keys, tests, build. Smoke 200/307, no runtime errors.
- Wave 14 LIVE (21 Dec): `dpl_HkZwcYE8nHp2GxzZGt3dk6FYPouT`, commit `2110fee`. Ships analytics S14 on Website Journey: campaign
  rows (visits, visits with an order, honest small numbers), ?campaign= filter control, and "Share a tracked link" helper (place,
  page, EN/SW → copy link built on the configured public address). No migration. ▲/▼ campaign changes not included yet.
  Checks: typecheck, eslint src (0 errors), i18n 2,172 keys, tests, build. Smoke 200/307, no runtime errors.
- Wave 15 LIVE (21 Dec): `dpl_5T7FWZRGjRnwgmDVvRwucaarxsyj`, commit `7282850`. Sidebar collapse/expand moves things only
  sideways: 0 px vertical change over 1,398 frame samples in 42 runs (docs/qa/ADMIN-SIDEBAR-NO-JUMP/REPORT.md).
- Wave 16 LIVE (22 Dec): `dpl_6obdndKzi6z5yKZ2J1TfLTHVX3Wn`, commit `7a544fc`. Ships: clean page loader (old page no longer
  shows at half opacity behind "Opening page"; 81 mid-load frames pixel-checked, docs/qa/ADMIN-LOADER-CLEAN/); admin no-jump
  pass on page entry, lists, disclosures and Journey (docs/qa/ADMIN-NO-JUMP/); S5 Overview alerts card + briefing alerts
  (dismiss for today); Overview Stock watch and briefing now use the S7 in-stock forecast; S8 Regular customers due to reorder
  (Reports, owners/managers, WhatsApp only with consent); S11 Records and streaks on Progress. Live migrations
  `20261222090000_overview_alerts` and `20261222100000_customer_rhythm` applied and recorded via live-migrations.ps1
  (rollbacks in docs/qa/ANALYTICS-S5 and -S8 reports). Checks: typecheck, eslint src (0 errors), i18n 2,276 keys, 144 test
  files, build. Smoke / /sw /shop /track-order 200, /admin 307; no runtime errors.
- Wave 17 LIVE (22 Dec): `dpl_7qZeDfXBeR1yaDM66vck4qVxxpYZ`, commit `36b33f2`. Ships analytics S15 on Website Journey: "Split by"
  (funnel per language/source/device, small groups merged into Other, weakest step flagged, ?split= address), "Where visitors
  leave" (last page of sessions without an order) and "Started checkout but did not send". Live migration
  `20261222110000_web_funnel_split` applied and recorded (rollback: docs/qa/ANALYTICS-S15/rollback.sql). S0e checkout reasons not
  built. 30 new SW strings pending native review. Checks: typecheck, eslint src (0 errors), i18n 2,305 keys, 1,512 tests, build.
  Smoke 200/307, no runtime errors. Note: S15 explanatory paragraphs are long; owner finds the admin overwhelming, so trim later.
- Wave 18 LIVE (22 Dec): `dpl_9T3VvaMntdv7tHY6p73TMaU7AL6i`, commit `15e5ba4`. Ships analytics S9 Goals: Owner-only goal
  form (monthly/weekly, first period Feb 2027 per D4, typical +10% suggestion after three full months), revisions kept and
  audited, pace bars on Progress and a compact goal row on the Overview weekly card; money goals hidden from order staff. Polish:
  balanced goal dialog spacing; badge wording no longer repeated in explanations (Overview + Progress, EN/SW). Live migration
  `20261222130000_progress_goals` applied and recorded (rollback in docs/qa/ANALYTICS-S9/). 49 SW strings pending native
  review. Checks: typecheck, eslint src (0 errors), i18n 2,354 keys, 1,529 tests, build. Smoke 200/307, no runtime errors.
- Wave 19 LIVE (22 Dec): `dpl_AxnjoDmbNaDhH1RiJZtQUPuq7fqx`, commit `8204c4b`. Ships: admin + sign-in font switched to
  self-hosted Plus Jakarta Sans (one family, weights <= 600, tabular figures, inline first-paint subset so 0 px shift on
  font load; 720 views checked; docs/qa/ADMIN-FONT-JAKARTA/); S12 Deliveries by zone and reason on Progress (counts only
  under 20 sent); S13 Order speed on Progress + Opening hours in Store Settings (default Mon-Sat 08:00-18:00, Sunday closed,
  from the plan; OWNER TO CONFIRM); S16 Opportunities tab on Website Journey (card height follows the tab, ?products=).
  Live migrations `20261222140000_delivery_performance`, `20261222150000_product_opportunities` (renumbered from 121600),
  `20261222153000_order_speed` applied and recorded. Checks: typecheck, eslint src (0 errors), i18n 2,457 keys, 1,566 tests,
  build. Smoke / /sw /shop /track-order 200, /admin 307, /admin/sign-in 200; no runtime errors.
- Wave 20 LIVE (22 Dec): `dpl_99i2u16PEB3WxMfUjc9Hfw1pMm82`, commit `e8298c9b`. Ships: Place Order / Cart bar no longer covered by
  footer links, matching checkout actions (docs/qa/CHECKOUT-BAR-FIX/); centred bilingual language pop-up; shared scroll lock for all
  modals; Glide Select everywhere; 8px scrollbars; paged admin lists with List/Board; calmer Website Journey; S0d search words.
  Live migrations `20261222160000`, `171000`, `180000`, `190000`, `191000`, `192000` applied and recorded (new read functions only).
  Checks: typecheck, eslint src (0 errors), i18n 2,515 keys, 1,694 tests (first run had 2 failures under load, not identified; full
  rerun passed), build. Signed-in admin lists not checked on live. Next: docs/plans/MOBILE-REDESIGN-PLAN.md.
- Wave 21 LIVE (22 Dec): `dpl_5deD6TkDnHCvnSFV3deSfJkmXrCs`, commit `16cbbfcf`. Star Border glow removed from the hero button and
  retired (owner rule in [[DESIGN]]).
- Wave 22 LIVE (22 Dec): `dpl_B285ozaAV3i2HzFvEqUqaTF49NV6`, commit `c5bc7ab8`. Mobile plan Groups 1 and 2 plus hero images: checkout
  field errors, saved drafts, step-by-step Back, lasting receipt, connection recovery (30 local submissions, 30 orders); Back closes
  panels first; place kept on language switch, filtering and rotation; Brand filter at 1024px+; hero cut-outs 790 KB to 30-108 KB;
  Track Order offline. No migrations. Checks: typecheck, eslint src (0 errors), i18n 2,529 keys, 1,739 tests, build. Evidence:
  docs/qa/MOBILE-FIX-*/. Watch: Shop By Need changed category once on a rotation test, not reproduced. Real phones untested. New SW
  copy pending native review. Next: owner approval of docs/design/mobile-redesign/ (Group 3).
- Wave 23 LIVE (22 Dec): `dpl_HJ87tMaPtyyyZ7rgyaf1E4vwD69W`, commit `a46fd50b`. Sized cut-outs for the Home shelf and 404 tiles.
- Wave 24 LIVE (23 Dec): `dpl_BJ1SWoZcByVzPbkyPRWmtHZmV8pD`, commit `f4bfd2d2`. Owner feedback of 23 Dec: storefront money as TZS
  (docs/qa/TZS/); arrow swap plays once over 620 ms from a small hover area; phone and tablet menu and cart use the desktop side
  drawer; no arrow circles on the phone hero (docs/qa/OWNER-DEC23-MOTION/). No migrations. Checks: typecheck, eslint src (0 errors),
  i18n, 1,804 tests, build. Watch: one WebKit 320 SW language switch lost the shelf position, not reproduced. Real phones untested.
  Still a mockup awaiting approval: category patterns, new hero, shop paging and grid density (docs/design/mobile-redesign/).
- Wave 25 LIVE (23 Dec, owner: "push whatever is ready live"): `dpl_3WnQr856DXL6p8A57gT3eRWcknwT`, commit `9918e594`. The phone and
  tablet redesign plus the new Shop on laptops: Home, Shop with paging and products per row, new product card, product page, cart,
  checkout, receipt, Track Order, Contact, menu and search, faster start-up. No migrations. Checks: typecheck, eslint src (0 errors),
  i18n, 1,941 tests, build, live phone-size smoke in Chromium and WebKit, EN and SW, up to Checkout (no order placed), no runtime errors.
  Released before: the final full journey rerun, the native Kiswahili review and a real iPhone test. Known and being fixed: Home can
  jump when a panel closes with a classic scrollbar; search can close itself just above 1024px; heading half hidden after Next on
  phones in WebKit. Roll back to Wave 24 (`dpl_BJ1SWoZcByVzPbkyPRWmtHZmV8pD`) if needed.
- Wave 26 LIVE (23 Dec): `dpl_9HVQzuRKFgQQpK2prqxq5KqybYMX`, commit `ac233f48` (app code = `4f597f65`). The three known faults above,
  tablet turns on Shop, and cut-off product types on narrow cards. No migrations. 1,948 tests; final journey run on this exact code:
  no must-fix items (docs/qa/REDESIGN-JOURNEY/REPORT.md). OPEN: link taps sometimes do nothing in Playwright WebKit, also on the live
  site (2 of 130 Cart to Checkout on Wave 25); cause unknown, a safety net is being built (docs/qa/REDESIGN-LINK-TAPS/). Real iPhone
  and native Kiswahili review still outstanding.
- Wave 27 LIVE (24 Dec): `dpl_5wEwRhzRYMv4TeMmF3KuHAdm5i2p`, commit `6343f190`. Safety net for link taps nothing picks up
  (src/lib/a11y/link-recovery.ts): after 450 ms the page opens normally. No migrations. 1,984 tests. Cause of the dead taps still
  unknown; real iPhone check still wanted.
- Wave 28 LIVE (24 Dec): `dpl_7NNisXfRhWRzPUk1Mf3RAuF4FYY6`, commit `d7331e3c`. Owner feedback of 24 Dec: hero labels open left only,
  category hover from the whole card with one card moving at a time (docs/qa/OWNER-DEC24-MOTION/), product photos always centred
  (docs/qa/REDESIGN-CARD/), 1 or 2 per row on phones (docs/qa/REDESIGN-SHOP/), Jojo blue buttons and Archivo prices on laptops
  (docs/qa/LAPTOP-STYLE/). No migrations. 1,996 tests. Tablets keep 2/3/4 per row, laptops 3/4/5.
- Wave 29 LIVE (24 Dec): `dpl_59DdbetBXX9ooTXQvVjD397sLo3b`, commit `0d07cb49`. Live photos have versioned file names, so the pack
  measurements never applied and packs showed about a third too small. Now matched to the exact published file
  (scripts/build-card-frames.mjs, docs/qa/REDESIGN-CARD/). A photo replaced in Admin falls back to a centred, smaller view until the
  script is rerun. LESSON: local photo names differ from live, so check photo work with the published names. Image resizing is
  already on for live. No migrations. 1,998 tests.
- Admin font: owner says the dashboard feels bulky (Archivo 900 figures + Manrope labels). Four-way comparison on real
  screens at docs/design/admin-fonts/index.html (current, Inter, Geist, Plus Jakarta Sans). 22 Dec: OWNER CHOSE PLUS JAKARTA
  SANS (rule recorded in [[DESIGN]]). Frontend is switching the whole admin (evidence: docs/qa/ADMIN-FONT-JAKARTA/).
- In progress: admin lists step 1 (shared paging / page size / List-Board kit + Reorder list, reconciling with the font
  switch; Accessibility & Performance; plan docs/plans/ADMIN-LISTS-PLAN.md); S0d safer search vocabulary (Content &
  Localisation); Website Journey calmer explanations (SEO Researcher). Each goes live as soon as it is merged and the 5 checks pass.
- Note: the local Supabase lacked `jojo_dispatch_order` only because it was behind; it is in `20261221100000`, already live.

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
