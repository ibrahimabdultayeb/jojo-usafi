Read brain/BRAIN.md first: it is this project's front door.

# Jojo Usafi — shared agent instructions

Read `brain/BRAIN.md` first, then only the notes needed for the current task.
These instructions apply to Codex, Claude and any other agent in this repository.
The user's current request takes precedence over historical reference documents.

## Product and implementation boundaries

- Continue the existing production-intended storefront and admin. Preserve the
  approved Jojo Usafi designs; do not restart from a template or copy the older
  EcoPlus corporate website. EcoPlus is a product catalogue, not the retailer.
- Keep Next.js, React, TypeScript, Tailwind, Supabase and Vercel. Preserve English
  and Kiswahili. Use TZS and the agreed Tanzania business rules.
- Supabase is the operational database, auth and storage. Enforce permissions on
  the server and through RLS. Firebase is unapproved. The storefront reads
  Supabase; Google Sheets is a controlled catalogue-editing channel.
- SKU is stable. Keep order creation before WhatsApp and preserve the inventory,
  payment and audit trail. Never invent prices, delivery fees or business policies.
- Technical choices, reversible fixes and relevant checks are already authorised.
  Continue without repeated permission requests. Ask for business decisions,
  unavailable authentication, new spending or destructive production changes.
- Use the hosted development Supabase project. Do not spend time repairing
  Docker/WSL on the user's Windows PC or run a hosted database reset.

## Work ownership and efficient context

- The user has authorised a specialist team and parallel work. Use the eight
  roles in `brain/TEAM.md`; there is no two-agent ceiling or single-implementer
  default. Expand the team when an independent outcome warrants another owner.
- Run independent research, implementation and verification concurrently. Every
  editing worker uses its own branch/worktree and an explicit file scope. Assign
  one owner for a shared component or interface; integrate changes sequentially.
- The lead coordinates and integrates; it need not implement everything. Review
  the exact commit/diff and evidence. Reuse specialists rather than repeating
  whole-site audits. Never edit concurrently in the same working directory.
- Prefer the connected subscription accounts. Never silently switch to an API key,
  hosted credits, paid acceleration or another account. Respect reported limits.
- Start with ordinary reasoning effort; increase it for a difficult task. Avoid
  giant recurring audits, duplicate reviews and loading every document at startup.
- Save a short checkpoint before a handoff. A completed task needs an outcome,
  changed files, verification, limitations and the next useful action.

## Verification and design

- Reproduce the issue first. Inspect the shared component before adding page-level
  CSS overrides. Follow `brain/DESIGN.md` for visual requirements and use the approved
  animations in `brain/ANIMATIONS.md`, never a plain browser control or a new effect.
- Check loading, slow, empty, filtered-empty, error/retry, success and permission
  states where relevant. Failed requests must not become fake empty/zero data.
- Use real product images where available; never fabricate customer/order data
  in production. Fixtures are clearly labelled and isolated.
- Verify at 390, 430, 768, 1024, 1440, 1920 and 3440 CSS pixels when layout changes
  warrant it. Include reduced motion, keyboard operation and relevant EN/SW copy.
- Run checks appropriate to the change. `npm run typecheck`, `npm run lint`,
  `npm test` and `npm run build` exist; build requires Supabase configuration.
  Read a script before invoking it: database/QA scripts may create or change data.
- Follow the current gate policy at the top of `docs/TESTING_REQUIREMENTS.md`.
  The source audit found unsafe shared-data cleanup and false-pass QA paths;
  complete QA-01 before running existing shared-data mutation scripts, including
  `test:db`, browser QA and QA-account resets. Manual serialization alone does not
  fix target/cleanup defects. Worktrees do not isolate a shared database/account.
- Browser screenshots, browser assertions and authenticated end-to-end checks are
  different evidence. State which actually ran. Never label a fixture as a live
  authenticated test or an old test result as a new result.
- Follow the current launch checklist. A design score is not release approval.

## Git and secrets

- Check status, branch and remote before changing anything. Preserve the user's
  uncommitted work and divergent commits; no hard reset, clean, silent stash,
  force push or switch to an older checkout.
- For the initial Granular wave, all workers branch from the same verified HEAD
  of `setup/granular-workspace-2026-12-09`, containing these team instructions. Lead
  records/passes that exact SHA; do not branch from older staging without the setup.
  After setup is integrated, use current staging unless the task names another
  base. Use feature branches, checkpoints and review before integration.
- Do not deploy to production as part of workspace setup.
- Keep tokens, passwords, cookies and service credentials out of Git, screenshots
  and chat. Use the existing local secret store or Granular's project-scoped Vault.
  This repository is not a place to store AI account authentication.

More detailed standing product rules: `CLAUDE.md`, `docs/BUSINESS_RULES.md` and
`docs/PROJECT_CONSTITUTION.md`. Older visual directions in historical documents
are superseded by `brain/DESIGN.md` and the user's latest approved references.
