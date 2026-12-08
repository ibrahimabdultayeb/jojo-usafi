# Workflow

## Subscription roles

Starting allocation, to be adjusted from actual task quality and account usage:

| Role | Account | Work |
| --- | --- | --- |
| Jojo — Lead | Codex using ChatGPT Pro sign-in | Inspect, implement, run checks, maintain checkpoints and integrate reviewed changes |
| Jojo — Review | Claude using Claude Max sign-in | Focused UX/design judgement and independent review of a named diff and screenshots |
| Temporary specialist | Either verified subscription | Only a bounded independent task that benefits from delegation |

Granular Pro provides the workspace and orchestration. It does not combine or
expand the separate OpenAI and Anthropic usage allowances. Account labels in
Granular, not a model's name alone, determine the billing route.

Use the latest **available and verified** Sol for routine Codex work, Medium
effort initially; use an available Astra/High for hard cross-system problems.
For Claude, use an available Sonnet for straightforward reviews and an available
Opus for difficult design, architecture or reasoning reviews. These are starting
choices, not quality guarantees. Granular's catalogue may lag provider model
releases: record the actual working picker entry rather than inventing a model ID.

No automatic API/Hosted fallback, purchased credits, plan upgrades or paid speed
modes. Prefer the ordinary/Standard speed if offered. Record a limit and resume
later or explicitly hand off a bounded task to the other already-connected
subscription. Never create more accounts or sessions to evade a provider limit.

## Task loop

1. Lead reads `AGENTS.md`, [[STATE]] and only the task-relevant files. Check branch,
   clean/dirty state and existing work. Agree an observable acceptance condition.
2. Reproduce and record the defect. Implement the smallest coherent fix in the
   shared component or responsible layer; preserve business rules and real data.
3. Run proportionate checks and capture relevant browser evidence. Read operational
   scripts before running them. A missing login is a pending test, not a pass.
4. For a meaningful milestone, give Review the exact commit or patch, target
   behaviour and evidence paths. Review returns prioritised findings with file
   locations/reproduction steps and distinguishes observations from hypotheses.
5. Lead addresses supported findings, reruns affected checks, saves a checkpoint
   and updates [[STATE]]. Avoid endless review loops; after two passes, summarise
   unresolved issues and make a concrete next task.

Use one active implementation and an on-demand reviewer. If workers are authorised,
each editing worker uses its own worktree/branch with explicit path ownership.
Never let two workers rewrite a shared stylesheet or shared component concurrently.
The lead integrates one change at a time and checks the combined result.

## Context budget

- Keep one outcome per task; follow-on tasks read a short handoff rather than a
  growing transcript. Compact at a milestone, preserving key details in files.
- Disable irrelevant connectors for the current task. GitHub is normally useful;
  enable Vercel/Supabase/design sources only when needed. Avoid importing all of
  the user's business email, Drive files or unrelated projects into website work.
- Share focused diffs, small relevant files and evidence. Do not reread the entire
  repository, lockfile, screenshots and full build logs on every step.
- Check the provider's actual usage display after several representative tasks.
  There is no promised hours-per-day figure or fixed ratio between the two plans.
- Idle sessions need no artificial keep-alive task. Stop when the requested
  outcome and checks are complete; do not spend quota just to use every plan.

## Autonomy and boundaries

Routine local edits, tests, reversible technical fixes and checkpoints are within
scope. Keep normal tool protections; do not enable blanket full-machine access.
If the user enables Granular Boss Autopilot, it can process worker reports; that
does not approve new spending, business-rule changes or production actions.

Use only the development database for test mutations and pre-authorised fixture
identities. Do not reset the database, change real orders/payments or send customer
messages while testing. Keep deployment and production promotion explicit.

## Evidence to include at handoff

Task/outcome; commit and branch; changed paths; commands and results; browser
viewport/state coverage; screenshots/traces; unresolved limitations; next action.
No passwords, tokens, cookies, full environment dumps or sensitive test receipts.

Granular account checks and UI settings are verified on the user's PC. A commit
containing these notes is not proof that the app settings were applied.
