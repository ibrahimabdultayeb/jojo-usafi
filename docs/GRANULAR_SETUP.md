# Granular setup — Jojo Usafi

Prepared 9 December 2026. The user already owns Granular Pro, ChatGPT Pro and
Claude Max and reports both Claude and Codex connected. No additional purchase
is needed for this setup. This is a continuation of the existing application.

## 1. Verify the existing accounts

In **Settings → AI accounts**, open the existing Claude and Codex cards and run
**Verify connection** on each. Both should show Connected/Verified. Check the
account identity and subscription sign-in route. Do not sign out or recreate a
working account. Do not choose an API-key or Granular Hosted account by mistake.

Set Codex as default for the **Jojo Usafi** project. This affects new sessions;
check the account on an existing session separately. Select an available Sol with
Medium effort for routine implementation. Increase capability/effort for a hard
problem. Select the matching Claude account for the review session.

The repository's `.codex/config.toml` sets only a modest reasoning default. It
does not configure authentication, project trust, app permissions or a paid tier;
Granular's selected options can override it.

## 2. Open the correct checkout without losing local work

Previously used folder: `C:\Users\User\Documents\Jojo-Usafi`. Inspect before using
it: confirm its origin is `ibrahimabdultayeb/jojo-usafi`, inspect `git status` and
the branch/log. Preserve uncommitted work and divergent commits. Do not reset,
clean, overwrite `.env.local` or silently stash anything.

Fetch `setup/granular-workspace-2026-12-09` from that repository. Open that branch
in a **new sibling git worktree** rather than switching a dirty or busy checkout.
Granular can open the resulting folder as a project. If there is no existing
checkout, clone this branch into a new empty folder. Use the existing GitHub login.

This branch was prepared from staging commit
`83a5ca5f2b4c99d6804ba84213a300d8b71065bf`. It includes the latest documented
dashboard state work plus shared instructions and a Granular brain. If staging
has moved since setup, inspect the difference before integrating further changes.

Do not restore older `main` or archival copies over this branch. Work on a new
feature branch for implementation and merge deliberately into staging later.

## 3. Check the local environment

From the project terminal:

```text
node scripts/granular-preflight.mjs
```

This is a read-only local report. It does not install software, connect accounts,
contact Supabase, change stock, deploy, or print secret values. It checks local
tooling, Git state, dependency presence and configuration-variable availability.
Presence of a variable does not establish that its value or service is working.

Use the existing supported Node/npm installation; the project README requires
Node 20 or newer. Install locked dependencies with `npm ci` when needed. Existing
Playwright browser binaries may need installation if absent.

Configure the **development** Supabase variables from `.env.example` through the
project-scoped Vault or existing ignored local environment. Every worktree needs
its own environment/dependencies; never assume Git copied ignored local secrets.
Do not create blank values over a working environment. Basic browsing needs the
public Supabase URL/anon key; privileged maintenance/sync needs additional keys.

Start `npm run dev`, open `http://localhost:3000` in Preview and inspect the
storefront and `/admin/sign-in`. If port 3000 belongs to another project, choose
another port for this server without terminating that process. Admin testing
needs a designated development login; preserve the user's real Owner account.
Do not troubleshoot Docker/WSL: this project uses hosted development Supabase.

## 4. Use two clear roles

| Session | Connection | Responsibility |
| --- | --- | --- |
| Jojo — Lead | Codex / ChatGPT Pro | Implementation, checks, checkpoints and integration |
| Jojo — Review | Claude / Claude Max | Focused design and code review with evidence |

Start with Lead. Use Review only at a meaningful milestone. Keep the reviewer
read-only for the review. If it is assigned implementation later, create a separate
branch/worktree and explicit ownership for that task.

For automatic handoffs, make Lead the boss using its **… → Make this the boss**
menu. Choose **Autopilot on** if you want it to process worker reports while idle.
Then ask it to use the connected Claude account for the reviewer; workers otherwise
inherit the boss's account. Do not create a standing fleet or parallel duplicate
audits. The prompt below requests at most one reviewer for this project.

`brain/BRAIN.md` is the shared project entry point. The files already contain
current requirements, source references and pending checks. Do not overwrite them
with a generic starter brain. Other businesses/projects should have separate
folders, brains and connector scopes.

## 5. Connect only services needed for the task

GitHub: this repository. Vercel: this project's preview/build status. Supabase:
the development project when a database task needs it. Add design sources only
for a design task. Existing ChatGPT connections do not prove those connections
are active inside Granular; check the Granular connector status.

Use a native Granular connector when available. For a missing capability, use an
official supported CLI/MCP route. Keep secrets in the appropriate secure account
connection or project Vault; no credentials in prompts, Git or brain notes.
Start with read access for service inspection and enable only the writes required
by an authorised task. Leave unrelated mail, finance and Drive connectors out of
this website session.

## 6. First bounded task and acceptance

After setup is verified, reproduce dashboard state problems on orders, products
and inventory, then fix only demonstrated defects. Follow `brain/DESIGN.md`.
Verify affected states at relevant mobile/desktop/ultrawide widths, run appropriate
checks and ask the Claude reviewer to inspect the exact diff and screenshots.

Check the repository's scripts before invoking them. In particular `test:db`,
`qa:staff create`, `dev:orders`, `dev:zones`, cache and commerce verification may
create or change development data. They are not setup diagnostics.

Setup is complete only when:

- Both subscription account checks pass on this PC.
- The correct checkout is open; shared instructions and brain can be read.
- Local dependencies/configuration support the local preview.
- Lead and reviewer use the intended accounts; a short review handoff works.
- The first task has a checkpoint and honestly recorded test evidence.

## Paste into the Codex lead session once this branch is open

```text
Read AGENTS.md and brain/BRAIN.md, then docs/GRANULAR_SETUP.md. Continue the
existing Jojo Usafi project. Use my connected Codex subscription as Lead and
my connected Claude subscription as an on-demand reviewer. I authorise one
review worker for this project; keep review read-only and use a separate
worktree for any later code edits. No duplicate parallel audits or paid fallback.

First verify the checkout, shared notes, local tools, environment-variable
presence without printing values, and preview. Preserve existing local work
and secrets. Tell me which Granular UI checks still need my action rather
than claiming you changed settings you cannot access.

Then work on the bounded dashboard states task described in the setup guide.
Reproduce issues, fix the responsible shared components, check relevant
states and viewport widths, obtain a focused review, and save a checkpoint.
Do not alter business rules/data or promote to production. Continue ordinary
technical work autonomously and report evidence plus genuine blockers.
```

## Documentation used for this setup

- [Granular accounts](https://granular.build/docs/ai-accounts/)
- [Codex in Granular](https://granular.build/docs/integrate-codex/)
- [Claude and model connections](https://granular.build/docs/connect-an-llm/)
- [Boss/worker behaviour](https://granular.build/docs/boss-and-worker-agents/)
- [Project brain](https://granular.build/docs/digital-brain/)
- [Usage efficiency](https://granular.build/docs/long-chats-and-ai-usage/)
- [Codex authentication](https://learn.chatgpt.com/docs/auth)
- [Codex model selection](https://learn.chatgpt.com/docs/models)

Provider documentation and the working model picker are the authority for model
availability. Subscription prices are not interchangeable token budgets, and
neither paid plan establishes an unlimited unattended runtime.
