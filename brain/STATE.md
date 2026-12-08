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
- Previously recorded Windows folder: `C:\Users\User\Documents\Jojo-Usafi`.
  It is a location hint, not evidence that this PC has that exact checkout.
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

## Work that remains

1. Verify the local checkout and both subscription accounts; get a local preview.
2. Run one bounded dashboard states task using [[DESIGN]]: loading, slow response,
   empty/filtered-empty, error/retry, success and unauthorised. Reproduce defects
   before changing anything; do not rewrite already working components.
3. Test admin orders, inventory and permissions with designated development data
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

## Handoff format

For each completed task record the branch and commit, concrete issue and outcome,
changed paths, commands actually run, screenshot/trace paths, checks still pending
and next task. Keep this section short; put larger evidence in `docs/qa/`.

Workspace activation is **pending on the user's PC** until the checks in
`docs/GRANULAR_SETUP.md` are completed. This setup changes guidance and adds a
read-only diagnostic; it does not change the website or its database.
