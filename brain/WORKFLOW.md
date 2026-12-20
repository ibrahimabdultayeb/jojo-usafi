# Workflow

## Team and subscriptions

The user has authorised parallel specialists. Use [[TEAM]] and [[TASKS]]; there
is no arbitrary two-agent ceiling. Start independent work together and expand
for another useful, non-overlapping deliverable. Multiple implementers are
welcome in separate worktrees. The lead coordinates and integrates their results.

Granular Pro supplies workspace/orchestration capacity. Its unlimited worker count
does not expand or pool the separate provider allowances. Each worker must show
the intended connected subscription account. A model name alone is not evidence
of its billing route. See the [official worker documentation](https://granular.build/docs/boss-and-worker-agents/).

Starting allocation: Codex for Lead, Frontend, Backend, QA and Accessibility &
Performance; Claude for Design, SEO and Content. These are adjustable assignments,
not claims that one provider is universally better. Specialists can review,
research or implement within their assigned scopes.

Use an available verified Sol with Medium effort for routine Codex work, raising
capability/effort for a hard problem. For Claude, begin with available Sonnet for
routine tasks and use available Opus for difficult design/architecture/reasoning.
Use the working model picker; do not invent unavailable model IDs. Review task
quality and actual provider usage after a work wave, then rebalance.

No automatic API/Hosted fallback, purchased credits, upgrades or paid acceleration.
When an account reaches its allowance, checkpoint and wait for reset, or assign
an independent task to the other already-connected subscription within its own
allowance. Do not retry repeatedly or create extra accounts to evade limits.

## Task and ownership loop

1. Lead reads `AGENTS.md`, [[STATE]] and relevant queue entries; checks branch,
   local work and current commit. For the first wave, record the verified setup
   checkout HEAD and pass that exact SHA as every worker's common base. Do not
   branch them from staging that lacks the team setup. Each task has an observable
   acceptance condition.
2. Claim the task in [[TASKS]] with worker, branch/worktree, starting commit,
   allowed paths/interfaces, and dependencies. Lead alone edits this queue.
3. Give a self-contained brief: role prompt, issue/evidence, allowed changes, test
   constraints, output and stop condition. Send only relevant files.
4. Run independent tasks in parallel. Give shared CSS, data contracts, migrations
   and translations one owner per task. Other workers can research or verify
   meanwhile; they do not race to edit the same files.
5. Reproduce before fixing. Implement in the responsible shared component or
   layer; preserve business rules. Checkpoint each coherent step.
6. Run proportionate checks. Give the exact commit/diff and evidence to a relevant
   reviewer: Design for layout, QA for workflows, Backend for SQL. Review the
   changed outcome and likely regressions, not the whole website again.
7. Lead integrates one change at a time, checks the combined result, updates the
   queue/state and assigns the next ready task without routine permission requests.
   Resolve ordinary merge conflicts using the task contract. Never discard
   unmerged work or silently overwrite another worker's changes.

No shared mutable checkout for concurrent editors. Assign separate development
server ports; do not terminate another worker's server. Worktrees need their own
dependencies/ignored environment, supplied securely rather than committed.

## Testing and release

Follow the current policy at the top of [testing requirements](../docs/TESTING_REQUIREMENTS.md).
QA-01 is a prerequisite for existing shared-data mutation scripts: the
source review found snapshot cleanup that can overwrite another writer and a
PASS path that skips authenticated scenarios. This restriction includes `test:db`,
QA-account resets and browser QA; the DB suite also has a target-binding gap. Do not exercise those routines on
shared data before they are hardened.

Independent source/offline checks and isolated browser fixtures can run in
parallel. Database, QA-account and Sheet mutations need a verified target,
run-owned fixtures and one project-wide mutation lease. Until that mechanism
exists, Lead explicitly serializes authorised safe runs; documentation alone
does not make an unsafe cleanup routine safe.

Missing accounts or required scenarios are BLOCKED, not PASS. Distinguish source
analysis, synthetic rendered tests, current authenticated runs and historical
results. Follow [[DESIGN]], including actual CSS viewport widths, keyboard use,
normal/reduced motion and relevant EN/SW content. Still images cannot prove
animation, focus behaviour or successful persistence.

Use new migrations; preserve migration history. When the owner asks for a deployment,
deploy to production unless they say not to (see [[Decisions]]); business values and
new spending remain explicit decisions. Never run a hosted database
reset or use real customer orders as disposable fixtures.

## Useful ongoing work

Wake specialists when a change affects them: SEO for routes/content; Design and
Accessibility for UI; Backend and QA for state/transactions; Content for language
and catalogue copy. At a release candidate, combine their evidence into one
readiness record. Add each new finding once, with an owner and acceptance test.

Granular Boss Autopilot can advance assigned work while the app/provider permit
it; it does not guarantee unlimited unattended runtime. These files configure no
recurring monitoring schedule. Idle roles await a useful trigger instead of
producing keep-alive reports or repeated arbitrary ratings.

## Context and handoff

Keep one outcome per task. Use concise handoffs rather than the full transcript.
Read relevant files, not the whole repo every time. Use task-relevant connectors:
GitHub normally, Vercel/Supabase/design sources when needed. Keep unrelated email,
finance and Drive material outside this website's context.

Reports include task ID, status, base/result commit, changed paths, evidence level,
commands/results, viewport/state coverage, limitations and next action. Use
`done`, `needs-review`, `blocked` or `failed` honestly. Include no credentials or
real customer details. Put larger evidence in `docs/qa/`; Lead consolidates it.

Account settings, native workers and Preview must be verified inside Granular.
Repository instructions alone do not create or activate those sessions.
