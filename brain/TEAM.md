# Specialist team

The user authorised a broader team on 9 December 2026. Start with one coordinator
and seven useful specialists. This is a reusable roster, not a ceiling: add an
independent specialist when its outcome justifies one. Reuse existing roles for
follow-up work. Native sessions are not yet verified as created in Granular.

## Roles

| Session name | Starting subscription | Concrete responsibility | Role brief |
| --- | --- | --- | --- |
| Jojo — Lead | Codex / ChatGPT Pro | Priorities, ownership, integration, checkpoints and release evidence | [Lead](../docs/agents/lead.md) |
| Jojo — Frontend | Codex / ChatGPT Pro | Responsive UI, shared states, loaders, drawers and interaction fixes | [Frontend](../docs/agents/frontend.md) |
| Jojo — Backend | Codex / ChatGPT Pro | Order/stock integrity, auth/RLS, retries, sync and maintenance | [Backend](../docs/agents/backend.md) |
| Jojo — QA | Codex / ChatGPT Pro | Reproduction, safe fixtures, browser workflows and regression gates | [QA](../docs/agents/qa.md) |
| Jojo — Design | Claude / Claude Max | Visual hierarchy, consistency and usability against approved references | [Design](../docs/agents/design.md) |
| Jojo — SEO | Claude / Claude Max | Technical SEO, search-intent research, metadata/schema and indexing checks | [SEO](../docs/agents/seo.md) |
| Jojo — Accessibility & Performance | Codex / ChatGPT Pro | Keyboard/focus, reduced motion, contrast, image and rendering costs | [Accessibility & Performance](../docs/agents/accessibility-performance.md) |
| Jojo — Content | Claude / Claude Max | EN/SW copy, merchandising controls, catalogue/media accuracy | [Content](../docs/agents/content.md) |

Account assignments are adjustable based on task results and actual allowance.
The aim is completed verified work, not an equal number of messages per provider.
Each worker must explicitly use its assigned connected subscription; workers
otherwise inherit the boss's account. Do not assume choosing a Claude model
alone selects the Claude Max billing route.

## First work wave

The source audit is already saved in [the evidence record](../docs/TEAM_AUDIT_2026-12-09.md).
Do not ask six workers to repeat it. Check only the assigned finding, then act.
After the local preflight, these jobs can start together:

| Owner | First outcome | Initial ownership / constraint |
| --- | --- | --- |
| QA | QA-01: harden fixture safety and coverage accounting | QA scripts/test support; no shared-data mutation until safeguards work |
| Backend | BE-01: restrict lifecycle bypasses | New migrations and relevant DB regression tests; live testing depends on QA-01 |
| Frontend | UI-01: correct denied/error states | Inventory/media routes, admin state/catalogue query boundary |
| Design | UX-01: dashboard acceptance baseline | Review evidence and a proposed state/spacing specification, no shared CSS edits |
| SEO | SEO-01: EN/SW indexing contract | Route metadata/robots/sitemap; reserve paths before editing |
| Accessibility & Performance | AP-01: language-dialog keyboard contract | LanguageGate and focused isolated tests; coordinate shared controls with Frontend |
| Content | CONTENT-01: homepage controls/content contract | Inspect and document expected switches/copy; hand implementation to the named owner |

Lead checks overlap before dispatch. A missing runtime login does not block
source work, offline regression tests or isolated fixtures. It does block claiming
an authenticated pass. When a task is ready to integrate, review its exact commit.
The larger queue and dependencies are in [[TASKS]].

## Work ownership

One task owns each changed shared file/interface at a time, including dictionaries,
`site-content`, catalogue data contracts and global CSS. A worker requesting an
extra path sends Lead a reason; Lead adjusts the scope without involving the user
for routine technical decisions. Backend owns new migration sequencing; QA owns
shared test infrastructure. Specialists may suggest or review changes outside
their ownership but may not silently implement them.

For the first wave, Lead verifies the setup checkout contains these instructions,
records its exact HEAD SHA and passes that same base to every worker. Do not branch
workers from older staging without this setup. Thereafter use the task's named
integrated base. Use a separate branch/worktree for every editing worker. Prefer branch names
`work/<task-id>-<short-purpose>` and record the actual paths. Use a distinct local
server port per worker. Database and account state are shared even when Git is
isolated: follow [[WORKFLOW]] and the current testing policy.

Lead maintains [[TASKS]], [[STATE]] and the integrated checkpoint. Workers return
reports or task-specific evidence under `docs/qa/<task-id>/`; they do not compete
to rewrite the shared queue or brain. A useful specialist owns an outcome, not
an indefinite instruction to keep looking busy.

## Definition of done

A task is done when its acceptance condition is demonstrated, scoped checks pass,
any required independent review is addressed, and the exact commit/evidence is
recorded. Source findings alone are not browser reproduction. Screenshots alone
are not motion or persistence evidence. A skipped required check is a blocker.
No specialist can declare production ready by giving the design a higher score.

A compact worker report:

```text
Task / role:
Status: needs-review | done | blocked | failed
Base commit / result commit / worktree:
Observed problem and resulting behaviour:
Changed paths:
Checks actually run and results:
Evidence: source | isolated fixture | authenticated runtime
Screenshots/traces (if applicable):
Remaining limitations or missing input:
Next useful task:
```

## When roles should resume

- New layout/control: Design and Accessibility review the changed interaction.
- New route, product template or approved copy: SEO checks indexing and content.
- Order, stock, auth or sync change: Backend and QA check transaction boundaries.
- New language strings, merchandising controls or photography: Content checks
  the visible promise against the actual source and approved product identity.
- Release candidate: Lead requests a scoped acceptance pass from each relevant
  specialist and consolidates the result on one candidate commit.

Future Search Console or analytics reviews need an actual connected property and
available data. Do not invent ranking, traffic or conversion measurements. No
recurring task or external publishing permission is implied by a role's name.

Activation: [Granular setup](../docs/GRANULAR_SETUP.md) and
[copy-paste team start prompt](../docs/GRANULAR_TEAM_START.md).
