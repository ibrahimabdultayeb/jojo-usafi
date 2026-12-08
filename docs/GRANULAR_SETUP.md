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
problem. Select the matching Claude subscription account explicitly for the
Design, SEO and Content workers. Check each worker rather than relying on inheritance.

The repository's `.codex/config.toml` sets only a modest reasoning default. It
does not configure authentication, project trust, app permissions or a paid tier;
Granular's selected options can override it.

## 2. Open the correct checkout without losing local work

Use exactly **`C:\Users\ADMIN\Jojo-Usafi`**, directly inside the ADMIN user
folder. The user clarified this location; do not put the project inside JARVIS
or add unnecessary directory nesting.

Inspect the destination first. If absent or empty, clone
`https://github.com/ibrahimabdultayeb/jojo-usafi` at branch
`setup/granular-workspace-2026-12-09` directly into that destination. Use the
existing GitHub login. If it already contains a checkout, confirm the repository,
Git root, status and history before updating. Preserve all uncommitted work,
divergent commits and ignored environment files; no reset, clean or silent stash.

If an existing checkout elsewhere has work to preserve, leave it intact; use the
requested empty destination for the prepared checkout/worktree. If the requested
folder itself contains conflicting work, report the concrete conflict instead of
overwriting it or silently choosing a different path.

Open `C:\Users\ADMIN\Jojo-Usafi` as the Jojo Usafi project in Granular. The
existing JARVIS project and its files remain separate.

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

## 4. Activate the specialist team

The user has authorised a broader team. Use [the eight-role roster](../brain/TEAM.md):
Lead, Frontend, Backend, QA, Design, SEO, Accessibility & Performance, and Content.
The roster links a separate role brief for every session. This is a starting team,
not a two-agent ceiling; add another owner for a distinct useful outcome.

Use Codex/ChatGPT Pro for Lead, Frontend, Backend, QA and Accessibility & Performance.
Use Claude/Claude Max for Design, SEO and Content. These are adjustable assignments.
Explicitly select each account: workers otherwise inherit the boss's connection.
Prefer ordinary/default effort for routine tasks, stronger reasoning for a hard
problem, and rebalance using actual task quality and provider usage.

Make Lead the boss using **… → Make this the boss**, then choose **Autopilot on**
for automatic worker-report handoffs. Paste the
[team activation prompt](GRANULAR_TEAM_START.md). It asks the boss to create or
reuse the seven specialists and start separate first-wave outcomes concurrently.
Native worker sessions are created by Granular, not merely by these Markdown files.

Lead records the verified HEAD of this setup checkout and uses that exact commit
as every first-wave worker's base, so their worktrees retain the team instructions.
Every editing worker gets a separate branch/worktree and explicit file ownership.
Lead integrates changes sequentially and checks the combined result. Independent
research and isolated tests can continue while another role implements. Shared
database/account mutations remain serialized and need the QA safeguards below.

The first source audit is already complete; use
[its findings](TEAM_AUDIT_2026-12-09.md) and [the assigned queue](../brain/TASKS.md)
instead of rediscovering the same problems. Keep the shared brain and approved
requirements. Other businesses/projects get separate folders and connector scopes.

Granular's worker capacity does not make provider usage unlimited. No automatic
API/Hosted fallback, extra credit purchase or paid acceleration. Idle specialists
wait for a relevant task rather than consuming allowance on duplicate reports.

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

## 6. First work wave and acceptance

After the local preflight, start QA-01, BE-01, UI-01, UX-01, SEO-01, AP-01 and
CONTENT-01 as described in [TEAM](../brain/TEAM.md). The roles have distinct outputs
and file scopes. The queue specifies dependencies and observable acceptance.

The source audit found unsafe snapshot restoration, independent test targets and
false PASS paths in existing QA scripts. **Complete QA-01 before running existing
shared-data mutation scripts.** Do useful source/isolated work meanwhile.
Check every script before invoking it. `test:db`, `qa:staff create`, `dev:orders`,
`dev:zones`, cache and commerce verification can change development data and are
not setup diagnostics. Follow the current [testing policy](TESTING_REQUIREMENTS.md).

Use the user's [design requirements](../brain/DESIGN.md) for dashboard work:
reproduce supported issues, fix shared causes, verify relevant states and actual
viewport widths, and obtain a focused review of the exact diff/evidence.

Setup is complete only when:

- Both subscription account checks pass on this PC.
- The correct checkout and shared notes are open, preserving existing changes.
- Local dependencies/configuration support Preview.
- The boss and seven specialist sessions use their intended accounts; a real
  handoff works and active tasks have separate ownership/worktrees.
- At least one useful task has a reviewed checkpoint with truthful test evidence.

Prepared files and audit findings are complete; these native activation checks
remain pending until observed in Granular. Use the
[copy-paste team start prompt](GRANULAR_TEAM_START.md) to activate the setup.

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
